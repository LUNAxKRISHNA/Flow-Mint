export const DEFAULT_ICONS = { appName: "", padding: 8, background: "#ffffff", isTransparent: true, isRounded: false }
export const GOOD_SIDE = 512 // px, the largest icon
const SAFE_CIRCLE = 0.8 // of the side; phones may cut off everything outside it

/**
 * Every picture in an icon set. `isSolid` ones always have a background and square corners, because
 * phones cut the shape themselves.
 */
export const ICONS = {
  tab16: { size: 16 },
  tab32: { size: 32 },
  tab48: { size: 48 },
  apple: { size: 180, name: "apple-touch-icon.png", isSolid: true },
  small: { size: 192, name: "icon-192.png" },
  large: { size: 512, name: "icon-512.png" },
  maskable: { size: 512, name: "icon-maskable-512.png", isSolid: true, isMaskable: true },
}

/**
 * Where the logo goes in an icon. It is never stretched.
 * @param {{ w: number, h: number }} logo
 * @param {{ size: number, isMaskable?: boolean }} icon
 * @param {number} padding - In percent of the side
 */
export function placeLogo(logo, { size, isMaskable }, padding) {
  let scale = (size * (1 - (2 * padding) / 100)) / Math.max(logo.w, logo.h)
  if (isMaskable) scale = Math.min(scale, (size * SAFE_CIRCLE) / Math.hypot(logo.w, logo.h))
  const [w, h] = [logo.w * scale, logo.h * scale]
  return { x: (size - w) / 2, y: (size - h) / 2, w, h }
}

/** What to tell the user about a logo. */
export function checkLogo({ w, h, isVector }) {
  const warnings = []
  if (!isVector && Math.max(w, h) < GOOD_SIDE) warnings.push(`This logo is ${w} × ${h} px, so large icons will look soft. Use one of ${GOOD_SIDE} px or more, or an SVG.`)
  if (Math.abs(w / h - 1) > 0.02) warnings.push("This logo is not square, so it gets empty space on two sides.")
  return warnings
}

/**
 * Put PNG files into one ICO file.
 * @param {{ size: number, bytes: Uint8Array }[]} images - Up to 256 px
 */
export function writeIco(images) {
  const header = new DataView(new ArrayBuffer(6 + 16 * images.length))
  header.setUint16(2, 1, true) // an icon, not a cursor
  header.setUint16(4, images.length, true)
  let offset = header.byteLength
  images.forEach(({ size, bytes }, i) => {
    const at = 6 + 16 * i
    header.setUint8(at, size % 256) // 0 means 256
    header.setUint8(at + 1, size % 256)
    header.setUint16(at + 4, 1, true)
    header.setUint16(at + 6, 32, true) // bits per pixel
    header.setUint32(at + 8, bytes.length, true)
    header.setUint32(at + 12, offset, true)
    offset += bytes.length
  })
  return new Blob([header, ...images.map(({ bytes }) => bytes)], { type: "image/x-icon" })
}

export function writeManifest({ appName, background }) {
  const name = appName.trim() || "My website"
  return `${JSON.stringify({
    name,
    short_name: name,
    start_url: "/",
    display: "standalone",
    background_color: background,
    theme_color: background,
    icons: [
      { src: "/icon-192.png", sizes: "192x192", type: "image/png" },
      { src: "/icon-512.png", sizes: "512x512", type: "image/png" },
      { src: "/icon-maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  }, null, 2)}\n`
}

export const ICON_TAGS = `<!-- Put the other files in the main folder of your website, and these lines inside <head> -->
<link rel="icon" href="/favicon.ico" sizes="16x16 32x32 48x48">
<link rel="apple-touch-icon" href="/apple-touch-icon.png">
<link rel="manifest" href="/site.webmanifest">
`
