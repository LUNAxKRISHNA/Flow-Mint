import { expect, it } from "vitest"
import { describeResults } from "./exportBatch"

const items = [{ image: { file: { size: 1_000_000 } } }, { image: { file: { size: 500_000 } } }]

it("says what an export did", () => {
  expect(describeResults(items, [{ blob: { size: 200_000 }, fits: true }, { blob: { size: 100_000 }, fits: true }])).toBe("1.5 MB before, 300 KB now: 80% smaller.")
  expect(describeResults(items, [{ blob: { size: 200_000 }, fits: false }, { error: "x" }]))
    .toBe("1.0 MB before, 200 KB now: 80% smaller. 1 image is still larger than you asked for. 1 image could not be made. The list of images shows which.")
})
