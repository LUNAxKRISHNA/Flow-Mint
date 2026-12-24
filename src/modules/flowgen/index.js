import { lazy } from "react"
import { FileText } from "lucide-react"
import CertificateStack from "./components/CertificateStack"

export default {
  id: "flowgen",
  number: "01",
  name: "FlowGen",
  action: "Make certificates",
  description: "Turns one design and a CSV into a finished PDF or PNG for every row.",
  category: "Create",
  icon: FileText,
  words: "certificate badge letter invitation name tag bulk generate document template csv png",
  Art: CertificateStack,
  start: { label: "New project", path: "/flowgen/new" },
  pages: [
    { path: "/flowgen", Page: lazy(() => import("./pages/Projects")) },
    { path: "/flowgen/new", Page: lazy(() => import("./pages/Onboarding")) },
    { path: "/flowgen/:id", Page: lazy(() => import("./pages/Editor")) },
  ],
  // Addresses used before FlowGen became a module
  redirects: { "/setup": "/flowgen/new", "/editor": "/flowgen" },
}
