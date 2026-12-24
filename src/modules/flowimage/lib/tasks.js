import { AppWindow, Crop, FileType, Minimize2, PencilLine, Scaling, Stamp } from "lucide-react"

/** What the tool can do. All except the icon set can be combined. */
export const TASKS = {
  resize: { title: "Resize", detail: "Fit a size, or fill it exactly", icon: Scaling },
  compress: { title: "Compress", detail: "Choose a quality or a largest file size", icon: Minimize2 },
  convert: { title: "Convert", detail: "Change to JPG, PNG, or WebP", icon: FileType },
  crop: { title: "Crop and turn", detail: "Give all images the same shape", icon: Crop },
  rename: { title: "Rename", detail: "Number files, or add the date", icon: PencilLine },
  watermark: { title: "Add watermark", detail: "Put text or a logo on every image", icon: Stamp },
  icons: { title: "Make an icon set", detail: "Turn a logo into website and app icons", icon: AppWindow },
}

/** The sections of the settings, in the order in which the export does them. */
export const SECTIONS = ["crop", "resize", "watermark", "convert", "compress", "rename"]
