import { newProject } from "@/shared/storage/projects"

/** Everything about a new FlowGen project apart from its template image. */
export function blankProject({ name, thumbnail }) {
  return newProject({
    name,
    thumbnail,
    placeholders: [],
    mappings: {},
    filenameHeader: null,
    exportFormat: "pdf",
    csvFileName: null,
  })
}
