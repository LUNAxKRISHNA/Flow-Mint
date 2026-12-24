import ProjectListPage from "@/shared/projects/ProjectListPage"

const countFields = ({ placeholders: { length } }) => `${length} field${length !== 1 ? "s" : ""}`

export default function Projects() {
  return (
    <ProjectListPage
      tool="flowgen"
      label="01 — FlowGen"
      noun="project"
      text="Saved in this browser only, so clearing its site data removes them. CSV files are not saved."
      describe={countFields}
    />
  )
}
