import { describe, expect, it } from "vitest"
import { TemplateError, readTemplate } from "./template"

describe("readTemplate", () => {
  it("explains which files work when it gets another kind", async () => {
    const file = new File(["hello"], "notes.docx", { type: "application/msword" })
    await expect(readTemplate(file, () => {})).rejects.toThrow(TemplateError)
    await expect(readTemplate(file, () => {})).rejects.toThrow("Use a PNG, JPG, WebP, or PDF file.")
  })
})
