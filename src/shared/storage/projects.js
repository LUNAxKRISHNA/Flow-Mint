/**
 * Projects saved in this browser with IndexedDB.
 *
 * The template image is stored apart from the rest of the project: it is large and
 * never changes, so autosave does not rewrite it and the project list does not load it.
 */
const DB_NAME = "flowmint"
const DB_VERSION = 1

/** A storage problem with a message that can be shown to the user. */
export class ProjectError extends Error {
  /** False when saving again would fail in the same way. */
  canRetry = true
}

function finalError(message) {
  return Object.assign(new ProjectError(message), { canRetry: false })
}

let dbPromise = null

function openDb() {
  dbPromise ??= new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, DB_VERSION)
    request.onupgradeneeded = () => {
      request.result.createObjectStore("projects", { keyPath: "id" })
      request.result.createObjectStore("templates")
    }
    request.onsuccess = () => {
      const db = request.result
      // Reconnect next time if the browser drops the connection or another tab upgrades it
      db.onclose = () => { dbPromise = null }
      db.onversionchange = () => { db.close(); dbPromise = null }
      resolve(db)
    }
    request.onerror = () => reject(request.error)
  }).catch((err) => {
    dbPromise = null
    throw err
  })
  return dbPromise
}

function toProjectError(err) {
  if (err instanceof ProjectError) return err
  console.error("Project storage failed:", err)
  if (err?.name === "QuotaExceededError") {
    return new ProjectError("There is no storage space left for this site. Delete projects you no longer need and try again.", { cause: err })
  }
  return new ProjectError("Your browser did not allow FlowMint to use its storage. Private windows and strict privacy settings can cause this.", { cause: err })
}

/**
 * Run one transaction over both stores. `work` calls `finish` with the result and wraps
 * its request handlers in `guard`, so that an error thrown anywhere cancels every change.
 */
async function transact(mode, work) {
  try {
    const db = await openDb()
    return await new Promise((resolve, reject) => {
      const tx = db.transaction(["projects", "templates"], mode)
      let result
      let failure = null
      const attempt = (fn) => {
        try {
          fn()
        } catch (err) {
          failure = err
          tx.abort()
        }
      }
      const guard = (fn) => (event) => attempt(() => fn(event.target.result))
      tx.oncomplete = () => resolve(result)
      tx.onabort = () => reject(failure ?? tx.error)
      attempt(() => work({
        projects: tx.objectStore("projects"),
        templates: tx.objectStore("templates"),
        guard,
        finish: (value) => { result = value },
      }))
    })
  } catch (err) {
    throw toProjectError(err)
  }
}

/** Random and permanent. `crypto.randomUUID` is missing on plain http, such as a phone on the dev server. */
export function newId() {
  return Array.from(crypto.getRandomValues(new Uint8Array(8)), (b) => b.toString(16).padStart(2, "0")).join("")
}

function mustExist(project) {
  if (!project) throw finalError("This project no longer exists. It may have been deleted in another tab.")
  return project
}

/** A new project that is not stored yet. `fields` is whatever else the tool keeps in it. */
export function newProject({ name, thumbnail = null, ...fields }) {
  const now = Date.now()
  return {
    id: newId(),
    name,
    thumbnail,
    createdAt: now,
    updatedAt: now,
    revision: 1,
    ...fields,
  }
}

/** Store a project made with `newProject`. */
export async function createProject(project, templateImage) {
  await transact("readwrite", ({ projects, templates }) => {
    projects.add(project)
    templates.add(templateImage, project.id)
  })
}

/** Older projects do not name their tool. */
const withTool = (project) => ({ tool: "flowgen", ...project })

/**
 * Projects without their template image, most recently edited first.
 * @param {string} [tool] only the projects of this tool
 */
export async function listProjects(tool) {
  const all = await transact("readonly", ({ projects, guard, finish }) => {
    projects.getAll().onsuccess = guard(finish)
  })
  return all
    .map(withTool)
    .filter((project) => !tool || project.tool === tool)
    .sort((a, b) => b.updatedAt - a.updatedAt)
}

/** One project including `templateImage`, or null if there is none with this id. */
export function getProject(id) {
  return transact("readonly", ({ projects, templates, guard, finish }) => {
    projects.get(id).onsuccess = guard((project) => {
      if (!project) return finish(null)
      templates.get(id).onsuccess = guard((templateImage) => finish({ ...withTool(project), templateImage }))
    })
  })
}

/**
 * Save editor changes.
 * @param {number} revision the revision these changes are based on, so that two tabs cannot overwrite each other
 * @returns {Promise<number>} the new revision
 */
export function saveProject(id, changes, revision) {
  return transact("readwrite", ({ projects, guard, finish }) => {
    projects.get(id).onsuccess = guard((project) => {
      if (mustExist(project).revision !== revision) {
        throw finalError("This project was changed in another tab. Reload the page to get the latest version.")
      }
      projects.put({ ...project, ...changes, updatedAt: Date.now(), revision: revision + 1 })
      finish(revision + 1)
    })
  })
}

/** Renaming keeps the revision, so it does not interrupt a tab where the project is open. */
export function renameProject(id, name) {
  return transact("readwrite", ({ projects, guard }) => {
    projects.get(id).onsuccess = guard((project) => projects.put({ ...mustExist(project), name }))
  })
}

/**
 * Remember that a row was emailed, or forget it. Keeps the revision, like renaming.
 * @param {string} key - From `planEmails`.
 * @param {"sent" | "unsure" | null} state - Null forgets it.
 */
export function recordEmail(id, key, state) {
  return transact("readwrite", ({ projects, guard }) => {
    projects.get(id).onsuccess = guard((project) => {
      const emailed = { ...mustExist(project).emailed }
      if (state) emailed[key] = state
      else delete emailed[key]
      projects.put({ ...project, emailed })
    })
  })
}

/** Forget every email of a project, so that all rows can be sent again. */
export function forgetEmails(id) {
  return transact("readwrite", ({ projects, guard }) => {
    projects.get(id).onsuccess = guard((project) => projects.put({ ...mustExist(project), emailed: {} }))
  })
}

/** @returns {Promise<string>} the copy's id */
export function duplicateProject(id) {
  return transact("readwrite", ({ projects, templates, guard, finish }) => {
    projects.get(id).onsuccess = guard((project) => {
      const now = Date.now()
      const copy = { ...mustExist(project), id: newId(), name: `${project.name} (copy)`, createdAt: now, updatedAt: now, revision: 1 }
      delete copy.emailed // the copy has not been emailed to anyone
      templates.get(id).onsuccess = guard((templateImage) => {
        projects.add(copy)
        templates.add(templateImage, copy.id)
        finish(copy.id)
      })
    })
  })
}

export function deleteProject(id) {
  return transact("readwrite", ({ projects, templates }) => {
    projects.delete(id)
    templates.delete(id)
  })
}
