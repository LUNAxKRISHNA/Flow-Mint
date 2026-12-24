import { DEFAULT_MARK } from "@/shared/watermark/watermark"

/** What a new batch does: nothing yet, except saving good copies without hidden details. */
export const DEFAULTS = {
  resize: "none", width: 1600, height: 1600, percent: 50, enlarge: false,
  shape: "original",
  format: "keep", background: "#ffffff",
  limit: "quality", quality: 80, maxKb: 200, mayShrink: false,
  pattern: "{name}", numberStart: 1,
  ...DEFAULT_MARK, markText: "© My photos", markColor: "#ffffff", markSize: 40, markAngle: 0, markOpacity: 70, markPlace: "bottom",
}

/** What each task on the start page turns on. */
const STARTS = {
  resize: { resize: "fit" },
  compress: {},
  convert: { format: "jpg" },
  crop: { shape: "1:1" },
  rename: { pattern: "image-{number}" },
  watermark: { mark: "text" },
}
const SWITCHES = ["resize", "format", "shape", "pattern", "mark"]

/**
 * The settings to start a task with: only that task is turned on, with the choices from last time.
 * @param {string} task
 * @param {Object} remembered - From `readRemembered`
 */
export function startTask(task, remembered) {
  const settings = { ...DEFAULTS, ...remembered }
  for (const key of SWITCHES) {
    const start = STARTS[task][key]
    const isUseful = remembered[key] !== undefined && remembered[key] !== DEFAULTS[key]
    settings[key] = start === undefined ? DEFAULTS[key] : isUseful ? remembered[key] : start
  }
  return settings
}

const STORAGE_KEY = "flowimage-settings"

/** Everything except the watermark image, which is only in memory. */
export function remember(settings) {
  const kept = { ...settings, markImage: undefined }
  if (kept.mark === "image") kept.mark = undefined
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(kept))
  } catch {
    // Blocked or full. The tool works without it.
  }
}

/** The settings from last time. Values of another kind, from an older version, are dropped. */
export function readRemembered() {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY)) ?? {}
    return Object.fromEntries(Object.entries(saved).filter(([key, value]) => key !== "markImage" && key in DEFAULTS
      && (typeof value === typeof DEFAULTS[key] || (value === null && ["width", "height"].includes(key)))))
  } catch {
    return {}
  }
}
