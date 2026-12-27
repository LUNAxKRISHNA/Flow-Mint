import { createProject, listProjects, newProject } from "@/shared/storage/projects"

/** What each email carries. */
export const ATTACHMENTS = {
  each: { label: "A file for each person", short: "One each", detail: "Certificates, tickets, or letters, matched to your list" },
  same: { label: "The same files for everyone", short: "Same for all", detail: "A schedule, a poster, or a form" },
  none: { label: "Only a message", short: "None", detail: "News, reminders, and invitations" },
}

/**
 * Everything about a new mailing.
 * @param {keyof ATTACHMENTS} attach
 * @param {Object} [source] - The project of another tool that its files come from.
 */
export function blankMailing(attach, source = null) {
  return newProject({
    tool: "flowmail",
    name: source ? `Email: ${source.name}` : "Mailing",
    source,
    settings: { attach, header: null, fileHeader: null, subject: "", body: "" },
    csvFileName: null,
  })
}

/** The mailing for the files of another tool. The same one each time, because it knows who got an email. */
async function openForSource(source) {
  const existing = (await listProjects("flowmail")).find((mailing) => mailing.source?.id === source.id)
  if (existing) return existing
  const mailing = blankMailing("each", source)
  await createProject(mailing, null)
  return mailing
}

/** Open the mailing for work from `getHandedWork`. Calling it again for the same work changes nothing. */
export function openHandedWork(work) {
  work.opening ??= openForSource(work.source).then((mailing) => {
    work.mailingId = mailing.id
    return mailing
  })
  return work.opening
}
