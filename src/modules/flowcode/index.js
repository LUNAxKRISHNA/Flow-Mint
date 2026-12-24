import { lazy } from "react"
import { QrCode } from "lucide-react"

export default {
  id: "flowcode",
  number: "02",
  name: "FlowCode",
  action: "Create QR codes",
  description: "Designs QR codes, one at a time or one for every row of a CSV.",
  category: "Create",
  icon: QrCode,
  words: "qr code barcode wifi link url scan business card contact vcard logo",
  start: { label: "New QR code", path: "/flowcode/new" },
  pages: [
    { path: "/flowcode", Page: lazy(() => import("./pages/Designs")) },
    { path: "/flowcode/new", Page: lazy(() => import("./pages/NewDesign")) },
    { path: "/flowcode/:id", Page: lazy(() => import("./pages/Designer")) },
  ],
}
