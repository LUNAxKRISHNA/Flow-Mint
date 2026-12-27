import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import { planEmails, sendEmails } from "./batch"
import { GmailError, toGmailError } from "./gmail"

beforeEach(() => { vi.useFakeTimers() })
afterEach(() => { vi.useRealTimers() })

const EMAILS = ["a", "b", "c", "d", "e"].map((key, index) => ({ key, index }))

/** Send with a list of results: undefined for success, or an error. Later ones succeed. */
async function run(results, { emails = EMAILS, controller = new AbortController(), ...options } = {}) {
  const emailed = {}
  const problems = []
  const send = vi.fn(async () => {
    const result = results.shift()
    if (result) throw result
  })
  const work = sendEmails({
    emails,
    prepare: async ({ key }) => `raw ${key}`,
    send,
    record: async (key, state) => { if (state) emailed[key] = state; else delete emailed[key] },
    onProblem: (email, message) => problems.push([email.key, message]),
    signal: controller.signal,
    ...options,
  }).then(() => null, (err) => err)
  await vi.runAllTimersAsync()
  return { error: await work, emailed, problems, send }
}
const problem = (kind) => new GmailError(kind, kind)

describe("planEmails", () => {
  const rows = [{ Email: " Ann@example.com " }, { Email: "ann@example.com" }, { Email: "none" }, { Email: "bob@example.com" }]
  it("marks repeated, wrong, and finished addresses", () => {
    const first = planEmails(rows, "Email", {})
    expect(first.map((e) => e.status)).toEqual(["ready", "ready", "invalid", "ready"])
    expect(first.map((e) => e.isRepeat)).toEqual([false, true, false, false])
    expect(first[0].address).toBe("Ann@example.com")
    const next = planEmails(rows, "Email", { [first[0].key]: "sent", [first[3].key]: "unsure" })
    expect(next.map((e) => e.status)).toEqual(["sent", "ready", "invalid", "unsure"])
  })
  it("holds back a row without its file, unless it was sent already", () => {
    const { key } = planEmails(rows, "Email", {})[0]
    expect(planEmails(rows, "Email", { [key]: "sent" }, () => false).map((e) => e.status)).toEqual(["sent", "noFile", "invalid", "noFile"])
  })
  it("knows people again after the rows are sorted, without storing the address", () => {
    const key = planEmails(rows, "Email", {})[3].key
    expect(planEmails([...rows].reverse(), "Email", {})[0].key).toBe(key)
    expect(key).not.toContain("bob")
  })
})

describe("sendEmails", () => {
  it("sends each email once", async () => {
    const { error, emailed, send } = await run([])
    expect(error).toBeNull()
    expect(send.mock.calls.map(([raw]) => raw)).toEqual(["raw a", "raw b", "raw c", "raw d", "raw e"])
    expect(Object.values(emailed)).toEqual(Array(5).fill("sent"))
  })
  it("records an email as unsure before sending it", async () => {
    const states = []
    await run([], { emails: EMAILS.slice(0, 1), record: async (_, state) => { states.push(state) } })
    expect(states).toEqual(["unsure", "sent"])
  })
  it("tries again while Gmail is busy", async () => {
    const { error, emailed, send } = await run([problem("busy"), problem("busy")])
    expect(error).toBeNull()
    expect(send).toHaveBeenCalledTimes(7)
    expect(emailed.a).toBe("sent")
  })
  it("stops when Gmail stays busy, and leaves the email to be sent later", async () => {
    const { error, emailed, send } = await run(Array.from({ length: 4 }, () => problem("busy")))
    expect(error.kind).toBe("busy")
    expect(send).toHaveBeenCalledTimes(4)
    expect(emailed).toEqual({})
  })
  it("skips a refused email, and never repeats one that may have been sent", async () => {
    const { error, emailed, problems, send } = await run([problem("rejected"), problem("unsure")])
    expect(error).toBeNull()
    expect(send).toHaveBeenCalledTimes(5)
    expect(emailed).toEqual({ b: "unsure", c: "sent", d: "sent", e: "sent" })
    expect(problems.map(([key]) => key)).toEqual(["a", "b"])
  })
  it("stops at once when the sign-in ends", async () => {
    const { error, emailed, send } = await run([undefined, problem("stopped")])
    expect(error.kind).toBe("stopped")
    expect(send).toHaveBeenCalledTimes(2)
    expect(emailed).toEqual({ a: "sent" })
  })
  it("stops after three problems in a row", async () => {
    const { error, send } = await run(Array.from({ length: 5 }, () => problem("unsure")))
    expect(error.kind).toBe("stopped")
    expect(send).toHaveBeenCalledTimes(3)
  })
  it("finishes the email on its way when stopped", async () => {
    const controller = new AbortController()
    const send = vi.fn(async () => controller.abort())
    const { error, emailed } = await run([], { controller, send })
    expect(error.name).toBe("AbortError")
    expect(send).toHaveBeenCalledTimes(1)
    expect(emailed).toEqual({ a: "sent" })
  })
  it("does not send when the record cannot be kept", async () => {
    const { error, send } = await run([], { record: async () => { throw new Error("full") } })
    expect(error.message).toBe("full")
    expect(send).not.toHaveBeenCalled()
  })
})

describe("toGmailError", () => {
  const reply = (reason) => ({ error: { errors: [{ reason }] } })
  it.each([
    [400, null, "rejected"],
    [401, reply("authError"), "stopped"],
    [403, reply("userRateLimitExceeded"), "busy"],
    [403, reply("dailyLimitExceeded"), "stopped"],
    [403, reply("insufficientPermissions"), "stopped"],
    [429, null, "busy"],
    [503, null, "unsure"],
  ])("reads %i %j as %s", (status, body, kind) => {
    expect(toGmailError(status, body).kind).toBe(kind)
  })
})
