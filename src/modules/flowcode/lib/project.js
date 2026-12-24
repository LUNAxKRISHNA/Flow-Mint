import { DEFAULT_DESIGN } from "@/shared/qr/design"
import { drawCode } from "@/shared/qr/drawing"
import { toSvg } from "@/shared/qr/output"
import { newProject } from "@/shared/storage/projects"
import { CONTENT_TYPES, buildText, emptyContent } from "./content"

/** A small picture for the list of designs. It never shows data from a CSV. */
export function makeThumbnail(content, design) {
  const draw = (text) => toSvg(drawCode(text, { ...design, width: 200 }, { caption: "" }))
  let svg
  try {
    svg = draw(buildText(content) || "FlowMint")
  } catch {
    svg = draw("FlowMint") // the content is too long
  }
  return `data:image/svg+xml,${encodeURIComponent(svg)}`
}

/**
 * Everything about a new design.
 * @param {"one" | "csv"} mode
 * @param {keyof CONTENT_TYPES} [type] - Content of a single code
 */
export function blankProject(mode, type = "text") {
  const content = emptyContent(type)
  return newProject({
    tool: "flowcode",
    name: mode === "csv" ? "Codes from a CSV" : `${CONTENT_TYPES[type].label} code`,
    thumbnail: makeThumbnail(content, DEFAULT_DESIGN),
    mode,
    content,
    design: DEFAULT_DESIGN,
    columns: { content: null, filename: null, caption: null },
    csvFileName: null,
    exportFormat: "png",
  })
}
