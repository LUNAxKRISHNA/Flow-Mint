import { describe, expect, it } from "vitest"
import { fillHtml, toEmailHtml, toText, upgradeBody } from "./html"
import { readFields } from "./message"

const row = { Name: "Zoë <b>&", "R&D": "Lab", Note: "a\nb" }

describe("fillHtml", () => {
  it("shows values as text, never as HTML", () => {
    expect(fillHtml("<p>Hi {{name}}</p>", { Name: `<img src=x onerror="a()">` })).toBe("<p>Hi &lt;img src=x onerror=&quot;a()&quot;&gt;</p>")
    expect(fillHtml("<p>{{R&amp;D}} {{Note}} {{Other}}</p>", row)).toBe("<p>Lab a<br>b {{Other}}</p>")
  })
  it("fills a field that is partly formatted, and keeps every tag", () => {
    expect(fillHtml("<p>{{Na<strong>me}} hi</strong></p>", { Name: "Bo" })).toBe("<p>Bo<strong> hi</strong></p>")
    expect(fillHtml("<p>{<em>{Name}</em>}</p>", { Name: "Bo" })).toBe("<p>Bo<em></em></p>")
  })
  it("does not join two lines", () => {
    const html = "<p>{{Na</p><p>me}}</p>"
    expect(fillHtml(html, { Name: "Bo", "Na\nme": "x" })).toBe(html)
  })
  it("does not fill a value that looks like a field", () => {
    expect(fillHtml("<p>{{A}}</p>", { A: "{{B}}", B: "x" })).toBe("<p>{{B}}</p>")
  })
})

describe("toText", () => {
  it("keeps lines, lists, and links", () => {
    const html = `<p>Hi <strong>you</strong>,</p><p></p><ul><li><p>One &amp; two</p></li><li><p>3 &lt; 4</p></li></ul><p>See <a href="https://a.com/?x=1">the site</a> or <a href="https://b.com">b.com</a></p>`
    expect(toText(html)).toBe("Hi you,\n\n- One & two\n- 3 < 4\nSee the site (https://a.com/?x=1) or b.com")
  })
  it("is empty without words", () => {
    expect(toText("<p></p><p> </p>")).toBe("")
  })
  it("finds the fields that are filled in", () => {
    expect(readFields(toText("<p>{{Na<strong>me</strong>}} {{X}}</p>"), ["Name"])).toEqual({ columns: ["Name"], unknown: ["X"] })
  })
})

it("puts every style on the element", () => {
  const html = toEmailHtml(`<p>a</p><p></p><p style="text-align: center">b</p><ol><li><p>c</p></li></ol>`)
  expect(html).toContain(`<p style="margin:0">a</p><p style="margin:0"><br></p><p style="margin:0;text-align: center">b</p><ol style="margin:0;padding-left:24px">`)
  expect(html).toMatch(/^<div style="font-family:Arial[^"]+">/)
})

it("turns an older message into paragraphs", () => {
  expect(upgradeBody("a < b\n\nc")).toBe("<p>a &lt; b</p><p></p><p>c</p>")
  expect(upgradeBody("<p>x</p>")).toBe("<p>x</p>")
  expect(upgradeBody("")).toBe("")
})
