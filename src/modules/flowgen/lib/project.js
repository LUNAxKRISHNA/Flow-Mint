import { newProject } from "@/shared/storage/projects"

/** Everything about a new FlowGen project apart from its template image. */
export function blankProject({ name, thumbnail, pageSize = null }) {
  return newProject({
    tool: "flowgen",
    name,
    thumbnail,
    pageSize, // of a PDF template in pt; missing in older projects
    placeholders: [],
    mappings: {},
    filenameHeader: null,
    exportFormat: "pdf",
    csvFileName: null,
  })
}
