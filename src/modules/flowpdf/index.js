import { lazy } from "react"
import { BookCopy } from "lucide-react"

export default {
  id: "flowpdf",
  number: "03",
  name: "FlowPDF",
  action: "Edit PDFs",
  description: "Merges PDFs and photos, splits PDFs, makes print sheets and images, compresses files, saves text as Markdown, and adds text, signatures, watermarks, and passwords.",
  category: "Prepare",
  icon: BookCopy,
  words: "print sheet pages per sheet n-up handout cut combine pdf reorder rotate merge split join photo image picture convert jpg jpeg png watermark stamp password lock unlock protect encrypt compress smaller size reduce shrink markdown md text extract ai edit write add sign signature annotate",
  pages: [{ path: "/flowpdf", Page: lazy(() => import("./pages/Workspace")) }],
}
