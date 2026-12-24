import { describe, expect, it } from "vitest"
import { CONTENT_TYPES, buildText, emptyContent, looksLikeBareLink, upgradeContent } from "./content"

const build = (type, values) => buildText({ ...emptyContent(type), [type]: values })

describe("buildText", () => {
  it("returns nothing for empty forms", () => {
    for (const type of Object.keys(CONTENT_TYPES)) expect(buildText(emptyContent(type))).toBe("")
  })

  it("keeps text as it is, without spaces around it", () => {
    expect(build("text", { value: " https://a.com/?b=c&d \n" })).toBe("https://a.com/?b=c&d")
  })

  it("builds Wi-Fi codes and escapes special characters", () => {
    expect(build("wifi", { ssid: "Club; A", security: "WPA", password: 'p:a\\s"s' })).toBe('WIFI:T:WPA;S:Club\\; A;P:p\\:a\\\\s\\"s;;')
    expect(build("wifi", { ssid: "Open", security: "nopass", password: "old", hidden: true })).toBe("WIFI:T:nopass;S:Open;H:true;;")
    expect(build("wifi", { ssid: "Club", security: "WPA" })).toBe("")
  })

  it("builds business cards, without the empty fields", () => {
    const card = {
      firstName: "Zoë", lastName: "Laurent, PhD", jobTitle: "Head; Design", organisation: "A & B",
      phone: "+91 (987) 65-4", email: " z@a.com ", website: "a.com/zoe",
    }
    expect(build("contact", card).split("\r\n")).toEqual([
      "BEGIN:VCARD", "VERSION:3.0", "N:Laurent\\, PhD;Zoë;;;", "FN:Zoë Laurent\\, PhD", "ORG:A & B", "TITLE:Head\\; Design",
      "TEL:+91987654", "EMAIL:z@a.com", "URL:https://a.com/zoe", "END:VCARD",
    ])
    expect(build("contact", { organisation: "Club", website: "http://club.org" }).split("\r\n")).toEqual([
      "BEGIN:VCARD", "VERSION:3.0", "N:;;;;", "FN:Club", "ORG:Club", "URL:http://club.org", "END:VCARD",
    ])
  })

  it("turns older email and phone designs into business cards", () => {
    const old = { type: "phone", text: { value: "a" }, wifi: {}, contact: { firstName: "Zoë" }, email: { to: "z@a.com" }, phone: { number: "123" } }
    expect(upgradeContent(old)).toEqual({
      type: "contact", text: { value: "a" }, wifi: {}, contact: { firstName: "Zoë", email: "z@a.com", phone: "123" },
    })
    expect(upgradeContent({ ...old, type: "text" }).type).toBe("text")
    expect(upgradeContent(emptyContent())).toEqual(emptyContent())
  })

  it("notices links without https", () => {
    expect(["example.com", "a.co.in/x?y=1"].every(looksLikeBareLink)).toBe(true)
    expect(["https://example.com", "Hello there.", "v1.0", "a@b.com"].some(looksLikeBareLink)).toBe(false)
  })
})
