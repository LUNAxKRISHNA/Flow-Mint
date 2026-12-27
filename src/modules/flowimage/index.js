import { lazy } from "react"
import { Images } from "lucide-react"
import SampleImages from "./components/SampleImages"

export default {
  id: "flowimage",
  number: "04",
  name: "FlowImage",
  action: "Change images",
  description: "Resizes, compresses, converts, crops, renames, and watermarks many images at once, and turns a logo into an icon set.",
  category: "Prepare",
  icon: Images,
  Art: SampleImages,
  words: "resize convert compress photo picture jpg jpeg png webp crop cut turn rotate smaller size reduce kb instagram rename number watermark stamp logo favicon icon ico app manifest",
  shot: "FlowImage, with four pictures and a crop frame around one of them",
  steps: [
    { title: "Add your images", text: "Up to 200 at once, or a logo for an icon set." },
    { title: "Set it once", text: "Resize, crop, convert, compress, and rename." },
    { title: "Compare and export", text: "See before and after, then save them all." },
  ],
  pages: [{ path: "/flowimage", Page: lazy(() => import("./pages/Workspace")) }],
}
