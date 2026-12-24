import { FONT_LIST } from "./fonts"

/** The fonts as options for a `<select>`, in groups. */
export default function FontOptions() {
  return [...new Set(FONT_LIST.map((font) => font.category))].map((category) => (
    <optgroup key={category} label={category}>
      {FONT_LIST.filter((font) => font.category === category).map(({ name }) => (
        <option key={name} value={name} style={{ fontFamily: name }}>{name}</option>
      ))}
    </optgroup>
  ))
}
