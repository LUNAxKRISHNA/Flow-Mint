const MAX_STEPS = 100

export const startHistory = (present) => ({ past: [], present, future: [], group: null, time: 0 })

/**
 * Undo history as a reducer.
 *
 * - `{ type: "change", update, group, within, time }` applies `update(present)`. Changes in a row
 *   with the same `group`, each at most `within` ms after the last, count as one step, so that
 *   undo reverts a whole drag or word instead of one pixel or letter.
 * - `{ type: "undo" }` and `{ type: "redo" }`
 */
export function historyReducer(state, action) {
  const { past, present, future } = state

  switch (action.type) {
    case "change": {
      const next = action.update(present)
      if (next === present) return state
      const { group = null, within = Infinity, time = 0 } = action
      const sameStep = group !== null && group === state.group && time - state.time <= within
      return {
        past: sameStep ? past : [...past, present].slice(-MAX_STEPS),
        present: next,
        future: [],
        group,
        time,
      }
    }
    case "undo":
      if (!past.length) return state
      return { past: past.slice(0, -1), present: past.at(-1), future: [present, ...future], group: null, time: 0 }
    case "redo":
      if (!future.length) return state
      return { past: [...past, present], present: future[0], future: future.slice(1), group: null, time: 0 }
    default:
      return state
  }
}
