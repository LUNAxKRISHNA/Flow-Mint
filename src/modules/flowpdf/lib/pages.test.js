import { describe, expect, it } from "vitest"
import { movePage, pagesOf, turnPages } from "./pages"

const pages = pagesOf({ id: "f", pages: [1, 2, 3, 4] })
const order = (list) => list.map((page) => page.index).join("")

it("makes one entry per page of a file", () => {
  expect(pages[2]).toEqual({ id: "f/2", fileId: "f", index: 2, turn: 0 })
})

describe("movePage", () => {
  it.each([["f/0", 2, "1203"], ["f/3", 0, "3012"], ["f/1", 99, "0231"], ["f/2", -5, "2013"]])("moves %s to %i", (id, to, expected) => {
    expect(order(movePage(pages, id, to))).toBe(expected)
  })

  it("changes nothing when there is nothing to move, so that undo gets no empty step", () => {
    expect(movePage(pages, "f/3", 9)).toBe(pages)
    expect(movePage(pages, "missing", 0)).toBe(pages)
  })
})

it("turns the chosen pages, and comes back around after four turns", () => {
  const turn = (list) => turnPages(list, (page) => page.index === 1)
  expect(turn(pages).map((page) => page.turn)).toEqual([0, 90, 0, 0])
  expect(turn(turn(turn(turn(pages))))).toEqual(pages)
})
