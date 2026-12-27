import { processImage, readImage, showOriginal } from "./process"

/** What a worker can do. */
export const JOBS = { read: readImage, process: processImage, original: showOriginal }
