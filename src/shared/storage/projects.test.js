import { IDBFactory } from "fake-indexeddb"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"

// A fresh database and module for each test
let store
beforeEach(async () => {
  vi.stubGlobal("indexedDB", new IDBFactory())
  vi.resetModules()
  store = await import("./projects")
})
afterEach(() => {
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
})

const create = async (name = "Certificate") => {
  const project = store.newProject({ name, thumbnail: "thumb", placeholders: [] })
  await store.createProject(project, `image of ${name}`)
  return project.id
}
const fields = [{ id: "f1", key: "Name", x: 10 }]

describe("projects", () => {
  it("creates a project and reads it back with its template", async () => {
    const id = await create()
    expect(await store.getProject(id)).toMatchObject({
      id, name: "Certificate", templateImage: "image of Certificate", thumbnail: "thumb", placeholders: [], revision: 1,
    })
    expect(await store.getProject("missing")).toBeNull()
  })

  it("lists the projects of one tool, and gives older ones to FlowGen", async () => {
    await create("Old")
    await store.createProject(store.newProject({ tool: "flowcode", name: "Code" }), null)
    expect((await store.listProjects()).map((p) => p.tool).sort()).toEqual(["flowcode", "flowgen"])
    expect((await store.listProjects("flowgen")).map((p) => p.name)).toEqual(["Old"])
  })

  it("remembers emails next to autosave, but not in a copy", async () => {
    const id = await create()
    await store.recordEmail(id, "a", "unsure")
    await store.recordEmail(id, "a", "sent")
    await store.recordEmail(id, "b", "unsure")
    await store.recordEmail(id, "b", null)
    await store.saveProject(id, { placeholders: fields }, 1)
    expect((await store.getProject(id)).emailed).toEqual({ a: "sent" })
    expect(await store.getProject(await store.duplicateProject(id))).not.toHaveProperty("emailed")
    await store.forgetEmails(id)
    expect((await store.getProject(id)).emailed).toEqual({})
  })

  it("saves changes and keeps the template", async () => {
    const id = await create()
    expect(await store.saveProject(id, { placeholders: fields }, 1)).toBe(2)
    expect(await store.getProject(id)).toMatchObject({ placeholders: fields, templateImage: "image of Certificate", revision: 2 })
  })

  it("refuses to overwrite changes from another tab", async () => {
    const id = await create()
    await store.saveProject(id, { placeholders: fields }, 1)
    await expect(store.saveProject(id, { placeholders: [] }, 1)).rejects.toThrow("changed in another tab")
    expect((await store.getProject(id)).placeholders).toEqual(fields)
  })

  it("can be renamed while it is open in another tab", async () => {
    const id = await create()
    await store.renameProject(id, "Diploma")
    await store.saveProject(id, { placeholders: fields }, 1)
    expect(await store.getProject(id)).toMatchObject({ name: "Diploma", placeholders: fields })
  })

  it("lists the most recently edited first, without template images", async () => {
    const now = vi.spyOn(Date, "now")
    now.mockReturnValue(1)
    const first = await create("First")
    now.mockReturnValue(2)
    const second = await create("Second")
    expect((await store.listProjects()).map((p) => p.id)).toEqual([second, first])
    now.mockReturnValue(3)
    await store.saveProject(first, {}, 1)
    const list = await store.listProjects()
    expect(list.map((p) => p.id)).toEqual([first, second])
    expect(list[0]).not.toHaveProperty("templateImage")
  })

  it("duplicates into an independent project", async () => {
    const id = await create()
    await store.saveProject(id, { placeholders: fields }, 1)
    const copyId = await store.duplicateProject(id)
    expect(copyId).not.toBe(id)
    await store.saveProject(copyId, { placeholders: [] }, 1)
    expect((await store.getProject(id)).placeholders).toEqual(fields)
    await store.deleteProject(id)
    expect(await store.getProject(copyId)).toMatchObject({ name: "Certificate (copy)", templateImage: "image of Certificate" })
  })

  it("deletes a project, after which it cannot be saved", async () => {
    const id = await create()
    await store.deleteProject(id)
    expect(await store.listProjects()).toEqual([])
    await expect(store.saveProject(id, {}, 1)).rejects.toThrow("no longer exists")
    await expect(store.renameProject(id, "x")).rejects.toThrow("no longer exists")
  })

  it("stores nothing when part of a project cannot be stored", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {})
    const broken = { name: "Broken", templateImage: () => {} } // functions cannot be stored
    await expect(store.createProject(broken)).rejects.toThrow()
    expect(await store.listProjects()).toEqual([])
  })

  it("explains when the browser blocks storage", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {})
    vi.stubGlobal("indexedDB", { open() { throw new DOMException("denied", "SecurityError") } })
    await expect(store.listProjects()).rejects.toThrow("did not allow")
  })

  it("makes ids that do not repeat", () => {
    const ids = new Set(Array.from({ length: 1000 }, store.newId))
    expect(ids.size).toBe(1000)
  })
})
