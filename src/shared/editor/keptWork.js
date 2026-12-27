/**
 * For work that is not saved: it stays here while someone visits another page of FlowMint.
 * Closing or reloading the tab loses it, so the browser asks first if something is unfinished.
 * Every tool makes its own.
 */
export function createKeptWork() {
  let work = null
  const askFirst = (event) => event.preventDefault()
  return {
    keptWork: () => work,
    keepWork(next, isUnfinished) {
      work = next
      if (isUnfinished) window.addEventListener("beforeunload", askFirst)
      else window.removeEventListener("beforeunload", askFirst)
    },
  }
}
