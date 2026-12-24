export const NO_LOCK = { isOn: false, password: "", repeat: "" }

/** What is wrong with the chosen password, or null. */
export function lockError({ isOn, password, repeat }) {
  if (!isOn) return null
  if (!password) return "Type a password, or turn the lock off."
  return password === repeat ? null : "The two passwords are not the same."
}
