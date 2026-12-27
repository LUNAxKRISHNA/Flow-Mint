import { lazy } from "react"
import { BookCopy } from "lucide-react"
import SamplePages from "./components/SamplePages"

export default {
  id: "flowpdf",
  number: "03",
  name: "FlowPDF",
  action: "Edit PDFs",
  description: "Merges PDFs and photos, splits PDFs, makes print sheets and images, compresses files, saves text as Markdown, and adds text, signatures, watermarks, and passwords.",
  category: "Prepare",
  icon: BookCopy,
  Art: SamplePages,
  words: "print sheet pages per sheet n-up handout cut combine pdf reorder rotate merge split join photo image picture convert jpg jpeg png watermark stamp password lock unlock protect encrypt compress smaller size reduce shrink markdown md text extract ai edit write add sign signature annotate",
  shot: "Edit PDF in FlowPDF, with a signature and a line of text on a page",
  steps: [
    { title: "Add your files", text: "PDFs and photos, up to 500 pages." },
    { title: "Choose what to do", text: "Merge, split, sign, compress, lock, and more." },
    { title: "Check and export", text: "See the pages first, then save your files." },
  ],
  pages: [{ path: "/flowpdf", Page: lazy(() => import("./pages/Workspace")) }],
}
