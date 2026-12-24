import { polygon, toSvgPath } from "@/shared/qr/path"
import { createZip } from "@/shared/export/zip"
import { download } from "@/shared/files/download"
import { drawSmooth, makeCanvas, shrinkCanvas, toBlob } from "./canvas"
import { ICONS, ICON_TAGS, placeLogo, writeIco, writeManifest } from "./icons"
import { kindOf } from "./types"

const LOGO_SIDE = 1024 // px, twice the largest icon
const CORNER = 0.2 // of the side

export const LOGO_ACCEPT = "image/png,image/jpeg,image/webp,image/svg+xml,.svg"

/**
 * An SVG with a size in px, because some browsers cannot draw one without.
 * @throws if it is not an SVG
 */
async function sizedSvg(file) {
  const root = new DOMParser().parseFromString(await file.text(), "image/svg+xml").documentElement
  if (root.nodeName !== "svg") throw new Error("Not an SVG")
  const box = (root.getAttribute("viewBox") ?? "").trim().split(/[\s,]+/).map(Number)
  const [w, h] = box.length === 4 && box[2] > 0 && box[3] > 0
    ? [box[2], box[3]]
    : [Number.parseFloat(root.getAttribute("width")) || 300, Number.parseFloat(root.getAttribute("height")) || 150]
  if (box.length !== 4) root.setAttribute("viewBox", `0 0 ${w} ${h}`)
  const scale = LOGO_SIDE / Math.max(w, h)
  root.setAttribute("width", w * scale)
  root.setAttribute("height", h * scale)
  root.removeAttribute("preserveAspectRatio")
  return new Blob([new XMLSerializer().serializeToString(root)], { type: "image/svg+xml" })
}

/** Browsers draw an SVG in an image without running scripts or loading anything from the internet. */
async function loadSvg(file) {
  const url = URL.createObjectURL(await sizedSvg(file))
  try {
    const image = new Image()
    image.src = url
    await image.decode()
    return image
  } finally {
    URL.revokeObjectURL(url)
  }
}

/**
 * Read a logo, and draw it large enough for every icon.
 * @returns {Promise<{ name: string, w: number, h: number, isVector: boolean, canvas: Object, url: string }>}
 *   `w` and `h` are its own size
 * @throws when the browser cannot read it
 */
export async function readLogo(file) {
  const isVector = kindOf(file) === "svg"
  const source = isVector ? await loadSvg(file) : await createImageBitmap(file)
  const { width: w, height: h } = source
  const scale = Math.min(1, LOGO_SIDE / Math.max(w, h))
  const { canvas } = drawSmooth((ctx, fullW, fullH) => ctx.drawImage(source, 0, 0, fullW, fullH), { w, h },
    Math.max(1, Math.round(w * scale)), Math.max(1, Math.round(h * scale)))
  source.close?.()
  return { name: file.name, w, h, isVector, canvas, url: URL.createObjectURL(await toBlob(canvas, "image/png")) }
}

function drawIcon(logo, icon, { padding, background, isTransparent, isRounded }) {
  const { size, isSolid } = icon
  const { canvas, ctx } = makeCanvas(size, size)
  if (isSolid || !isTransparent) {
    if (isRounded && !isSolid) ctx.clip(new Path2D(toSvgPath(polygon([[0, 0], [size, 0], [size, size], [0, size]], size * CORNER))))
    ctx.fillStyle = background
    ctx.fillRect(0, 0, size, size)
  }
  const { x, y, w, h } = placeLogo(logo, icon, padding)
  // Shrunk to whole pixels first, which keeps small icons sharp
  const small = shrinkCanvas(logo.canvas, Math.max(1, Math.round(w)), Math.max(1, Math.round(h)))
  ctx.drawImage(small.canvas, Math.round(x), Math.round(y))
  return canvas
}

/** @returns {Promise<Record<keyof ICONS, Blob>>} A PNG for every picture in the set */
export async function drawIcons(logo, settings) {
  const blobs = await Promise.all(Object.values(ICONS).map((icon) => toBlob(drawIcon(logo, icon, settings), "image/png")))
  return Object.fromEntries(Object.keys(ICONS).map((key, i) => [key, blobs[i]]))
}

/** The files of an icon set, as in the product requirements. */
export async function iconFiles(blobs, settings) {
  const tabs = ["tab16", "tab32", "tab48"]
  const ico = writeIco(await Promise.all(tabs.map(async (key) => ({ size: ICONS[key].size, bytes: new Uint8Array(await blobs[key].arrayBuffer()) }))))
  return [
    { name: "favicon.ico", blob: ico },
    ...Object.entries(ICONS).filter(([, icon]) => icon.name).map(([key, icon]) => ({ name: icon.name, blob: blobs[key] })),
    { name: "site.webmanifest", blob: new Blob([writeManifest(settings)]) },
    { name: "icons.html", blob: new Blob([ICON_TAGS]) },
  ]
}

/** Draw the set and download it. For `run` of `useExport`. */
export async function exportIcons({ logo, settings, signal, onProgress }) {
  const files = await iconFiles(await drawIcons(logo, settings), settings)
  onProgress(files.length)
  const zip = await createZip(files, signal)
  signal.throwIfAborted()
  download(zip, "icon-set.zip")
}
