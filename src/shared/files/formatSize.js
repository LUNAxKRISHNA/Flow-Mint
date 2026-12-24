/** A file size in words, such as "1.4 MB". */
export function formatSize(bytes) {
  if (bytes < 1000) return `${bytes} bytes`
  const [size, unit] = bytes < 999_500 ? [bytes / 1000, "KB"] : [bytes / 1e6, "MB"]
  return `${size < 10 ? size.toFixed(1) : Math.round(size)} ${unit}`
}
