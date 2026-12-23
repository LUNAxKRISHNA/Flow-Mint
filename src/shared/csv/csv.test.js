import { describe, expect, it } from "vitest"
import { matchHeader, parseCsv } from "./csv"

const parse = (...parts) => parseCsv(new Blob(parts))

describe("parseCsv", () => {
  it("reads headers and rows", async () => {
    expect(await parse("Name,Course\nAarav,Design\nSofia,Data\n")).toEqual({
      headers: ["Name", "Course"],
      rows: [{ Name: "Aarav", Course: "Design" }, { Name: "Sofia", Course: "Data" }],
      warnings: [],
    })
  })

  it("keeps commas, quotes and line breaks inside quoted values", async () => {
    const { rows } = await parse('Name,Note\r\n"Young, Alice","Said ""hi"""\r\nBob,"two\r\nlines"\r\n')
    expect(rows).toEqual([
      { Name: "Young, Alice", Note: 'Said "hi"' },
      { Name: "Bob", Note: "two\r\nlines" },
    ])
  })

  it("reads a single column of quoted names", async () => {
    const { headers, rows } = await parse('Name\n"Young, Alice"\n"Stone, Bob"')
    expect(headers).toEqual(["Name"])
    expect(rows.map((row) => row.Name)).toEqual(["Young, Alice", "Stone, Bob"])
  })

  it.each([";", "\t"])("detects %j as the separator", async (separator) => {
    const { rows } = await parse(["Name", "City"].join(separator), "\n", ["Ana", "Porto"].join(separator))
    expect(rows).toEqual([{ Name: "Ana", City: "Porto" }])
  })

  it("trims values and skips blank lines", async () => {
    const { rows } = await parse(" Name , City \n\n Ana , Porto \n , \n")
    expect(rows).toEqual([{ Name: "Ana", City: "Porto" }])
  })

  it("reads UTF-8 with a byte order mark, Windows-1252 and UTF-16", async () => {
    const expected = [{ Name: "Zoë" }]
    expect((await parse("\uFEFFName\nZoë")).rows).toEqual(expected)
    expect((await parse("Name\nZo", new Uint8Array([0xeb]))).rows).toEqual(expected)
    const utf16 = Uint8Array.from([..."\uFEFFName\nZoë"].flatMap((c) => [c.charCodeAt(0) & 255, c.charCodeAt(0) >> 8]))
    expect((await parse(utf16)).rows).toEqual(expected)
  })

  it("names blank columns and numbers repeated ones", async () => {
    const { headers, rows, warnings } = await parse("Name,,Name,Name (2)\na,b,c,d")
    expect(headers).toEqual(["Name", "Column 2", "Name (3)", "Name (2)"])
    expect(Object.values(rows[0])).toEqual(["a", "b", "c", "d"])
    expect(warnings).toHaveLength(2)
  })

  it("drops unused columns at the end without a warning", async () => {
    expect(await parse("Name,City,,\nAna,Porto,,\n")).toEqual({
      headers: ["Name", "City"],
      rows: [{ Name: "Ana", City: "Porto" }],
      warnings: [],
    })
  })

  it("fills short rows and warns about long ones", async () => {
    const { rows, warnings } = await parse("Name,City\nAna\nYoung, Alice, Leeds")
    expect(rows).toEqual([{ Name: "Ana", City: "" }, { Name: "Young", City: "Alice" }])
    expect(warnings).toEqual([expect.stringContaining("1 row has more values")])
  })

  it("explains files that cannot be used", async () => {
    await expect(parse("")).rejects.toThrow("empty")
    await expect(parse("Name,City\n")).rejects.toThrow("no rows")
    await expect(parse('Name\nAna\n"Bob\nCarl')).rejects.toThrow("near row 3")
  })
})

describe("matchHeader", () => {
  it("prefers the same name over a partial match", () => {
    expect(matchHeader("Name", ["Course Name", "name"])).toBe("name")
  })

  it("ignores case, spaces and punctuation", () => {
    expect(matchHeader("Certificate ID", ["certificate_id"])).toBe("certificate_id")
  })

  it("falls back to a partial match", () => {
    expect(matchHeader("Name", ["Date", "Full Name"])).toBe("Full Name")
  })

  it("handles names that are not in Latin letters", () => {
    expect(matchHeader("Name", ["名前", "नाम"])).toBeUndefined()
    expect(matchHeader("नाम", ["名前", "नाम"])).toBe("नाम")
  })

  it("never matches names without letters or digits", () => {
    expect(matchHeader("--", ["Name"])).toBeUndefined()
    expect(matchHeader("Name", ["#"])).toBeUndefined()
  })
})
