import { StrictMode } from "react"
import { prerender } from "react-dom/static"
import { StaticRouter } from "react-router-dom"
import App from "./App"

/** The HTML of one page, for `scripts/prerender.js`. Only used while building. */
export async function renderPage(path) {
  const { prelude } = await prerender(
    <StrictMode>
      <StaticRouter location={path}>
        <App />
      </StaticRouter>
    </StrictMode>,
    { progressiveChunkSize: Infinity }, // everything in its place, without scripts that move it there
  )
  return new Response(prelude).text()
}
