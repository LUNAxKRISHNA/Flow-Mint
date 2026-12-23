const CRC_TABLE = Uint32Array.from({ length: 256 }, (_, n) => {
  for (let bit = 0; bit < 8; bit++) n = n & 1 ? 0xedb88320 ^ (n >>> 1) : n >>> 1
  return n
})

function crc32(bytes) {
  let crc = -1
  for (let i = 0; i < bytes.length; i++) crc = CRC_TABLE[(crc ^ bytes[i]) & 0xff] ^ (crc >>> 8)
  return (crc ^ -1) >>> 0
}

/** Date and time as ZIP stores them. */
function dosTime(date) {
  const time = (date.getHours() << 11) | (date.getMinutes() << 5) | (date.getSeconds() >> 1)
  const day = ((date.getFullYear() - 1980) << 9) | ((date.getMonth() + 1) << 5) | date.getDate()
  return ((day << 16) | time) >>> 0
}

/** Little-endian fields, given as [bytes, value] pairs. */
function record(...fields) {
  const view = new DataView(new ArrayBuffer(fields.reduce((sum, [size]) => sum + size, 0)))
  let at = 0
  for (const [size, value] of fields) {
    if (size === 4) view.setUint32(at, value, true)
    else view.setUint16(at, value, true)
    at += size
  }
  return new Uint8Array(view.buffer)
}

/**
 * Pack files without compressing them, for data that is already compressed.
 * File contents stay in their blobs, and only one is read into memory at a time.
 * The result must be under 4 GB, with fewer than 65,536 files.
 *
 * @param {{ name: string, blob: Blob }[]} files
 * @param {AbortSignal} [signal]
 * @returns {Promise<Blob>}
 */
export async function createZip(files, signal) {
  const encoder = new TextEncoder()
  const time = dosTime(new Date())
  const parts = []
  const directory = []
  let offset = 0

  for (const { name, blob } of files) {
    signal?.throwIfAborted()
    const nameBytes = encoder.encode(name)
    const crc = crc32(new Uint8Array(await blob.arrayBuffer()))
    // Shared by both headers: version, UTF-8 names, no compression, time, checksum, sizes, name length
    const common = [[2, 20], [2, 0x0800], [2, 0], [4, time], [4, crc], [4, blob.size], [4, blob.size], [2, nameBytes.length], [2, 0]]

    const header = record([4, 0x04034b50], ...common)
    parts.push(header, nameBytes, blob)
    directory.push(record([4, 0x02014b50], [2, 20], ...common, [2, 0], [2, 0], [2, 0], [4, 0], [4, offset]), nameBytes)
    offset += header.length + nameBytes.length + blob.size
  }

  const directorySize = directory.reduce((sum, bytes) => sum + bytes.length, 0)
  const end = record([4, 0x06054b50], [2, 0], [2, 0], [2, files.length], [2, files.length], [4, directorySize], [4, offset], [2, 0])
  return new Blob([...parts, ...directory, end], { type: "application/zip" })
}
