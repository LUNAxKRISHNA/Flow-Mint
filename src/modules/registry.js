import flowgen from "./flowgen"
import flowcode from "./flowcode"
import flowpdf from "./flowpdf"
import flowimage from "./flowimage"
import flowsheet from "./flowsheet"
import flowmail from "./flowmail"
import { CAN_EMAIL } from "@/shared/mail/handoff"

/**
 * Every tool in the hub, in order. The routes, dashboard, and home page read this list.
 *
 * Each tool has an `id`, which is also its address, a `number`, `name`, `description`, `category`,
 * `icon`, and search `words`. A tool that is ready also has:
 * - `pages` ({ path, Page })
 * - `Art`, a drawing for its cards, and `action`, what it does in two or three words
 * - three `steps` ({ title, text }) for the home page, next to the screenshot `public/shots/<id>.webp`,
 *   which `shot` describes
 *
 * It may have `start` (a second link on its card) and `redirects` (old path → new path).
 */
export const TOOLS = [flowgen, flowcode, flowpdf, flowimage, flowsheet, ...(CAN_EMAIL ? [flowmail] : [])]

/** A tool without pages is still planned. */
export const isLive = (tool) => Boolean(tool.pages)

export const LIVE_TOOLS = TOOLS.filter(isLive)
