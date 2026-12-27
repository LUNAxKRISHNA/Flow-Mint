import { IDBFactory } from "fake-indexeddb"
import { beforeEach, expect, it, vi } from "vitest"

beforeEach(() => {
  vi.stubGlobal("indexedDB", new IDBFactory())
  vi.resetModules()
})

it("opens the same mailing for a project each time, so that nobody is emailed twice", async () => {
  const { openHandedWork } = await import("./mailing")
  const { recordEmail, getProject } = await import("@/shared/storage/projects")
  const source = { id: "p1", name: "Certificates", path: "/flowgen/p1" }
  const work = { source }
  const [first, again] = await Promise.all([openHandedWork(work), openHandedWork(work)])
  expect(again.id).toBe(first.id)
  expect(work.mailingId).toBe(first.id)
  await recordEmail(first.id, "a", "sent")
  const later = await openHandedWork({ source })
  expect(later.id).toBe(first.id)
  expect((await getProject(later.id)).emailed).toEqual({ a: "sent" })
  expect((await openHandedWork({ source: { ...source, id: "p2" } })).id).not.toBe(first.id)
})
