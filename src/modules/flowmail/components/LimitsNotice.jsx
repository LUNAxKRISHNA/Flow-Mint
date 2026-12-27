import { useState } from "react"
import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { MAX_ROWS } from "@/shared/export/formats"
import { MAX_EMAILS } from "../lib/batch"
import { MAX_FILE_BYTES } from "../lib/message"

const LIMITS = [
  [`${MAX_EMAILS} emails`, "at a time. Send the rest of a longer list after 24 hours."],
  ["About 500 emails a day", "from a personal Gmail account. This is Google's limit, and it includes tests and your other emails."],
  ["Up to 2,000 emails a day", "from a work or school account. Your organisation can set its own rules, and its admin may have to allow FlowMint first."],
  [`${MAX_ROWS} people`, "in one list."],
  [`${MAX_FILE_BYTES / 1e6} MB of files`, "in each email."],
]

let isAccepted = false // until the site is loaded again

const keepOpen = (e) => e.preventDefault()

/** Tells the user the limits when they enter FlowMail. Every page has it, and only OK closes it. */
export default function LimitsNotice() {
  const [isOpen, setIsOpen] = useState(!isAccepted)
  const accept = () => {
    isAccepted = true
    setIsOpen(false)
  }

  return (
    <Dialog open={isOpen}>
      <DialogContent hideClose onEscapeKeyDown={keepOpen} onInteractOutside={keepOpen} className="max-h-dvh overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Before you send</DialogTitle>
          <DialogDescription className="leading-relaxed text-foreground/70">
            These are the limits of FlowMail for now.
          </DialogDescription>
        </DialogHeader>
        <ul className="divide-y divide-foreground/15 border-y border-foreground/15 text-sm leading-relaxed">
          {LIMITS.map(([amount, detail]) => (
            <li key={amount} className="py-3"><strong>{amount}</strong> {detail}</li>
          ))}
        </ul>
        <DialogFooter>
          <Button onClick={accept}>OK</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
