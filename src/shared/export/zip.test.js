import { unzipSync } from "fflate"
import { describe, expect, it } from "vitest"
import { createZip } from "./zip"

const file = (name, text) => ({ name, blob: new Blob([text]) })
const read = async (zip) =>
  Object.entries(unzipSync(new Uint8Array(await zip.arrayBuffer()))).map(([name, bytes]) => [name, new TextDecoder().decode(bytes)])

describe("createZip", () => {
  it("can be unpacked, in order", async () => {
    const zip = await createZip([file("b.txt", "second"), file("Zoë.txt", "first"), file("empty.txt", "")])
    expect(await read(zip)).toEqual([["b.txt", "second"], ["Zoë.txt", "first"], ["empty.txt", ""]])
  })

  it("stores the standard checksum", async () => {
    const bytes = new Uint8Array(await (await createZip([file("a", "123456789")])).arrayBuffer())
    expect(new DataView(bytes.buffer).getUint32(14, true)).toBe(0xcbf43926)
  })

  it("stops when cancelled", async () => {
    await expect(createZip([file("a", "a")], AbortSignal.abort())).rejects.toMatchObject({ name: "AbortError" })
  })
})
