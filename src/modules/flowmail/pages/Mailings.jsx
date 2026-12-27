import ProjectListPage from "@/shared/projects/ProjectListPage"
import LimitsNotice from "../components/LimitsNotice"
import { ATTACHMENTS } from "../lib/mailing"

const describe = ({ source, settings }) => (source ? "Files from another tool" : ATTACHMENTS[settings.attach].label)

export default function Mailings() {
  return (
    <>
      <LimitsNotice />
      <ProjectListPage
        tool="flowmail"
        label="06 — FlowMail"
        noun="mailing"
        text="Saved in this browser only, so clearing its site data removes them. The message and who got it are saved, but your list and files are not."
        describe={describe}
      />
    </>
  )
}
