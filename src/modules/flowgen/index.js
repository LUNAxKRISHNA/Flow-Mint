import { lazy } from "react"
import { FileText } from "lucide-react"
import CertificateStack from "./components/CertificateStack"

export default {
  id: "flowgen",
  number: "01",
  name: "FlowGen",
  action: "Make bulk documents",
  description: "Turns one design and a CSV into a finished PDF or PNG for every row.",
  category: "Create",
  icon: FileText,
  words: "certificate badge letter invitation name tag bulk generate document template csv png",
  Art: CertificateStack,
  start: { label: "New project", path: "/flowgen/new" },
  shot: "The FlowGen editor, with a real row shown on a certificate",
  steps: [
    { title: "Load your template", text: "A certificate, letter, badge, or any design." },
    { title: "Place the text", text: "Add a field for each detail, and choose a font." },
    { title: "Add your list", text: "Upload a CSV, and export a file for every row." },
  ],
  pages: [
    { path: "/flowgen", Page: lazy(() => import("./pages/Projects")) },
    { path: "/flowgen/new", Page: lazy(() => import("./pages/Onboarding")) },
    { path: "/flowgen/:id", Page: lazy(() => import("./pages/Editor")) },
  ],
  // Addresses used before FlowGen became a module
  redirects: { "/setup": "/flowgen/new", "/editor": "/flowgen" },
}
