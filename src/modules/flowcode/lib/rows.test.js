import { describe, expect, it } from "vitest"
import { checkRows, chooseColumns, nameRows } from "./rows"

describe("rows", () => {
  it("finds rows without content and rows that are too long", () => {
    const rows = [{ Link: "a" }, { Link: "" }, { Link: "x".repeat(3000) }, { Link: "b" }]
    expect(checkRows(rows, "Link", "M")).toEqual({ ready: [0, 3], empty: [1], tooLong: [2] })
    expect(checkRows([{ Link: "x".repeat(2000) }], "Link", "H").tooLong).toEqual([0])
  })

  it("names rows from 1", () => {
    expect(nameRows([3])).toBe("Row 4")
    expect(nameRows([3, 8])).toBe("Rows 4 and 9")
    expect(nameRows([0, 1, 2, 3, 4])).toBe("Rows 1, 2, 3, and 2 more")
  })

  it("keeps columns that still exist and finds the content", () => {
    const none = { content: null, filename: null, caption: null }
    expect(chooseColumns(none, ["Name", "Ticket link"])).toEqual({ content: "Ticket link", filename: null, caption: null })
    expect(chooseColumns(none, ["Name", "Code"]).content).toBe("Name")
    expect(chooseColumns({ content: "Name", filename: "Old", caption: "ID" }, ["ID", "Name", "URL"])).toEqual({ content: "Name", filename: null, caption: "ID" })
  })
})
