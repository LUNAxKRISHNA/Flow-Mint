import { useAutosave } from "@/shared/storage/useAutosave"

/**
 * Autosave for an editor, including a browser that would not store the project at all.
 * @param {string | null} storageError - Why the project could not be stored, or null
 */
export function useProjectSaving(project, data, storageError) {
  const autosave = useAutosave(project, data, !storageError)
  if (storageError) return { status: "error", error: { message: storageError, canRetry: false }, canSave: false, saveNow: () => {} }
  return { ...autosave, canSave: true }
}
