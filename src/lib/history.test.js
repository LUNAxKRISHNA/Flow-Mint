import { describe, expect, it } from "vitest"
import { historyReducer, startHistory } from "./history"

const set = (value, options) => ({ type: "change", update: () => value, ...options })
const run = (...actions) => actions.reduce(historyReducer, startHistory(0))
const undo = { type: "undo" }
const redo = { type: "redo" }

describe("historyReducer", () => {
  it("undoes and redoes in order", () => {
    expect(run(set(1), set(2), undo).present).toBe(1)
    expect(run(set(1), set(2), undo, undo).present).toBe(0)
    expect(run(set(1), set(2), undo, undo, redo, redo).present).toBe(2)
  })

  it("does nothing at either end", () => {
    expect(run(undo).present).toBe(0)
    expect(run(set(1), undo, undo, redo, redo).present).toBe(1)
  })

  it("forgets undone steps after a new change", () => {
    expect(run(set(1), undo, set(5), redo).present).toBe(5)
  })

  it("treats one group as a single step", () => {
    const drag = { group: "drag-1" }
    expect(run(set(1), set(2, drag), set(3, drag), set(4, drag), undo).present).toBe(1)
    expect(run(set(2, drag), set(3, { group: "drag-2" }), undo).present).toBe(2)
  })

  it("starts a new step after a pause", () => {
    const typed = (value, time) => set(value, { group: "name", within: 1000, time })
    expect(run(typed("a", 0), typed("ab", 900), typed("abc", 1800), undo).present).toBe(0)
    expect(run(typed("a", 0), typed("ab", 900), typed("abc", 2500), undo).present).toBe("ab")
  })

  it("does not join a group across an undo", () => {
    const nudge = { group: "nudge" }
    expect(run(set(1, nudge), set(2), undo, set(3, nudge), undo).present).toBe(1)
  })

  it("ignores changes that change nothing", () => {
    expect(run({ type: "change", update: (value) => value }).past).toEqual([])
  })

  it("keeps a limited number of steps", () => {
    expect(run(...Array.from({ length: 150 }, (_, i) => set(i + 1))).past).toHaveLength(100)
  })
})
