// Works on images away from the page, so that it stays responsive

import { JOBS } from "./jobs"

self.onmessage = async ({ data: { kind, job } }) => {
  try {
    self.postMessage({ result: await JOBS[kind](job) })
  } catch (err) {
    self.postMessage({ error: String(err) })
  }
}
