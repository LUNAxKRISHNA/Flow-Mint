import { lazy } from "react"
import { Mail } from "lucide-react"
import SampleMail from "./components/SampleMail"

export default {
  id: "flowmail",
  number: "06",
  name: "FlowMail",
  action: "Email a whole list",
  description: "Sends everyone on a list their own email and file, from your Gmail.",
  category: "Send",
  icon: Mail,
  Art: SampleMail,
  words: "email mail bulk merge gmail send attachment newsletter message invite",
  start: { label: "New mailing", path: "/flowmail/new" },
  shot: "FlowMail with a message on the left, and the email of one person on the right",
  steps: [
    { title: "Add your list", text: "A CSV with email addresses, or straight from FlowGen." },
    { title: "Write once", text: "Names and other details are filled in for each person." },
    { title: "Send it", text: "Try it on yourself, then send from your own Gmail." },
  ],
  pages: [
    { path: "/flowmail", Page: lazy(() => import("./pages/Mailings")) },
    { path: "/flowmail/new", Page: lazy(() => import("./pages/NewMailing")) },
    { path: "/flowmail/:id", Page: lazy(() => import("./pages/Mailer")) },
  ],
}
