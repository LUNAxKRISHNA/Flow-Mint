/**
 * Files and pages are not saved, but they stay here while someone visits another page of FlowMint.
 * Closing or reloading the tab loses them, so the browser asks first if there is unfinished work.
 */
let work = null

const askFirst = (event) => event.preventDefault()

export const keptWork = () => work

export function keepWork(next, isUnfinished) {
  work = next
  if (isUnfinished) window.addEventListener("beforeunload", askFirst)
  else window.removeEventListener("beforeunload", askFirst)
}
