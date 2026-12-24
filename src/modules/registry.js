import flowgen from "./flowgen"
import flowcode from "./flowcode"
import flowpdf from "./flowpdf"
import flowimage from "./flowimage"
import flowsheet from "./flowsheet"

/**
 * Every tool in the hub, in order. The routes, dashboard, home page, and footer read this list.
 *
 * Each tool has an `id`, which is also its address, a `number`, `name`, `description`, `category`,
 * `icon`, and search `words`. A tool that is ready also has `pages` ({ path, Page }) and `action`
 * (its button at the top of the home page), and may have `start` (a second link on its card),
 * `Art` (a picture for its card), and `redirects` (old path → new path).
 */
export const TOOLS = [flowgen, flowcode, flowpdf, flowimage, flowsheet]

/** A tool without pages is still planned. */
export const isLive = (tool) => Boolean(tool.pages)

export const LIVE_TOOLS = TOOLS.filter(isLive)
