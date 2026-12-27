import { lazy } from "react"
import { QrCode } from "lucide-react"
import SampleCode from "./components/SampleCode"

export default {
  id: "flowcode",
  number: "02",
  name: "FlowCode",
  action: "Create QR codes",
  description: "Designs QR codes, one at a time or one for every row of a CSV.",
  category: "Create",
  icon: QrCode,
  Art: SampleCode,
  words: "qr code barcode wifi link url scan business card contact vcard logo",
  start: { label: "New QR code", path: "/flowcode/new" },
  shot: "The FlowCode designer, with a rounded green QR code",
  steps: [
    { title: "Add the content", text: "A link, Wi-Fi, contact, or a CSV for many codes." },
    { title: "Design it", text: "Set the colours, shape, logo, and caption." },
    { title: "Export it", text: "Save a PNG, SVG, or PDF, checked for scanning." },
  ],
  pages: [
    { path: "/flowcode", Page: lazy(() => import("./pages/Designs")) },
    { path: "/flowcode/new", Page: lazy(() => import("./pages/NewDesign")) },
    { path: "/flowcode/:id", Page: lazy(() => import("./pages/Designer")) },
  ],
}
