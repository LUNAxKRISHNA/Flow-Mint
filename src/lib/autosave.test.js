import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import { createAutosaver } from "./autosave"

beforeEach(() => vi.useFakeTimers())
afterEach(() => vi.useRealTimers())

function setup(save = vi.fn(async () => {})) {
  const statuses = []
  const autosaver = createAutosaver({ save, delay: 500, onStatus: (status) => statuses.push(status) })
  return { autosaver, save, statuses }
}

describe("createAutosaver", () => {
  it("writes only the last of several quick changes", async () => {
    const { autosaver, save, statuses } = setup()
    autosaver.change(1)
    await vi.advanceTimersByTimeAsync(400)
    autosaver.change(2)
    await vi.advanceTimersByTimeAsync(400)
    expect(save).not.toHaveBeenCalled()
    await vi.advanceTimersByTimeAsync(100)
    expect(save.mock.calls).toEqual([[2]])
    expect(statuses.at(-1)).toBe("saved")
    expect(autosaver.hasUnsaved()).toBe(false)
  })

  it("does not overlap saves, and writes changes made during one", async () => {
    let finish
    const save = vi.fn(() => new Promise((resolve) => { finish = resolve }))
    const { autosaver, statuses } = setup(save)
    autosaver.saveNow(1)
    autosaver.saveNow(2)
    const done = autosaver.saveNow(3)
    expect(save).toHaveBeenCalledTimes(1)
    finish()
    await vi.advanceTimersByTimeAsync(0)
    expect(save.mock.calls).toEqual([[1], [3]])
    expect(statuses).not.toContain("saved")
    finish()
    await done
    expect(statuses.at(-1)).toBe("saved")
  })

  it("keeps a failed change so that it can be tried again", async () => {
    const save = vi.fn().mockRejectedValueOnce(new Error("full")).mockResolvedValue()
    const { autosaver, statuses } = setup(save)
    await autosaver.saveNow("work")
    expect(statuses.at(-1)).toBe("error")
    expect(autosaver.hasUnsaved()).toBe(true)
    await autosaver.flush()
    expect(save.mock.calls).toEqual([["work"], ["work"]])
    expect(statuses.at(-1)).toBe("saved")
  })

  it("does nothing on flush when there is nothing to save", async () => {
    const { autosaver, save, statuses } = setup()
    await autosaver.flush()
    expect(save).not.toHaveBeenCalled()
    expect(statuses).toEqual([])
  })
})
