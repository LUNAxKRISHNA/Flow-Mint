import { expect, it } from "vitest"
import { nameImages } from "./names"

const today = new Date(2026, 11, 4)
const name = (names, pattern, numberStart = 1) =>
  nameImages(names.map((text) => ({ name: text, extension: "jpg" })), { pattern, numberStart }, today)

it("keeps the original name, with the new extension", () => {
  expect(name(["My photo (1).PNG", "ગુજરાત.webp", "a.b.jpeg"], "{name}")).toEqual(["My photo (1).jpg", "ગુજરાત.jpg", "a.b.jpg"])
  expect(name(["a.png"], "  ")).toEqual(["a.jpg"])
})

it("fills in numbers and the date", () => {
  expect(name(["a.png", "b.png"], "event-{number}", 9)).toEqual(["event-009.jpg", "event-010.jpg"])
  expect(name(["a.png"], "{DATE} {name} $&")).toEqual(["2026-12-04 a $&.jpg"])
  expect(name(["a", "b"], "{number}", 9999)).toEqual(["09999.jpg", "10000.jpg"])
})

it("never repeats a name", () => {
  const names = name(Array.from({ length: 200 }, (_, i) => (i % 2 ? "IMG.jpg" : "img.png")), "{name}")
  expect(new Set(names.map((text) => text.toLowerCase())).size).toBe(200)
  expect(new Set(name(["a", "b", "c"], "same")).size).toBe(3)
})

it("leaves out what file systems do not allow", () => {
  expect(name(["a/b:c?.png", "con.png", "...png", "../../x.png"], "{name}")).toEqual(["a_b_c_.jpg", "con_.jpg", "image.jpg", "_.._x.jpg"])
  expect(name([`${"x".repeat(300)}.png`], "{name}")[0]).toHaveLength(124)
})
