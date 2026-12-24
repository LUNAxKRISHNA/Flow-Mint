import { lazy } from "react"
import { Images } from "lucide-react"

export default {
  id: "flowimage",
  number: "04",
  name: "FlowImage",
  action: "Change images",
  description: "Resizes, compresses, converts, crops, renames, and watermarks many images at once, and turns a logo into an icon set.",
  category: "Prepare",
  icon: Images,
  words: "resize convert compress photo picture jpg jpeg png webp crop cut turn rotate smaller size reduce kb instagram rename number watermark stamp logo favicon icon ico app manifest",
  pages: [{ path: "/flowimage", Page: lazy(() => import("./pages/Workspace")) }],
}
