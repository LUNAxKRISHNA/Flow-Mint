import ProjectListPage from "@/shared/projects/ProjectListPage"
import { CONTENT_TYPES, upgradeContent } from "../lib/content"

const describe = ({ mode, content }) => (mode === "csv" ? "From a CSV" : CONTENT_TYPES[upgradeContent(content).type].label)

export default function Designs() {
  return (
    <ProjectListPage
      tool="flowcode"
      label="02 — FlowCode"
      noun="design"
      text="Saved in this browser only, so clearing its site data removes them. The content of single codes is saved too, but CSV files are not."
      describe={describe}
    />
  )
}
