/**
 * Runs after `vite build`. Puts the content of some pages into their HTML, for visitors that do not run
 * JavaScript, such as Google's check of the home page. All other addresses get `app.html`, which is empty.
 */
import { mkdir, readFile, rm, writeFile } from "node:fs/promises"
import path from "node:path"
import { pathToFileURL } from "node:url"
import { build } from "vite"

const PAGES = [
  { path: "/", file: "index.html" },
  { path: "/privacy", file: "privacy/index.html", title: "Privacy policy · FlowMint" },
]
const ROOT = '<div id="root"></div>'
const OUT = path.resolve("dist")
const TEMP = path.resolve("dist-ssr")

const shell = await readFile(path.join(OUT, "index.html"), "utf8")
if (!shell.includes(ROOT)) throw new Error(`dist/index.html has no ${ROOT}`)

try {
  await build({ logLevel: "warn", build: { ssr: "src/prerender.jsx", outDir: TEMP, copyPublicDir: false } })
  const { renderPage } = await import(pathToFileURL(path.join(TEMP, "prerender.js")))
  await writeFile(path.join(OUT, "app.html"), shell)
  for (const { path: page, file, title } of PAGES) {
    const html = await renderPage(page)
    if (!html.includes("<h1")) throw new Error(`${page} was built without its content`)
    const target = path.join(OUT, file)
    await mkdir(path.dirname(target), { recursive: true })
    await writeFile(target, shell
      .replace(ROOT, () => `<div id="root" data-page="${page}">${html}</div>`)
      .replace(/<title>.*?<\/title>/, (old) => (title ? `<title>${title}</title>` : old)))
    console.log(`${file} has its content (${Math.round(html.length / 1024)} kB)`)
  }
} finally {
  await rm(TEMP, { recursive: true, force: true })
}
