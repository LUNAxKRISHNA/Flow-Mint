import { useId, useState } from "react"
import { LockKeyhole, X } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Label } from "@/components/ui/label"
import { FIELD_CLASS } from "@/shared/editor/controls"

/**
 * Asks for the password of one locked PDF. It is only kept here until the file is open.
 * @param {(password: string) => Promise<string | null>} props.onUnlock - Resolves with what went wrong
 */
export default function UnlockForm({ file, isFirst, isBusy, onUnlock, onSkip }) {
  const id = useId()
  const [password, setPassword] = useState("")
  const [error, setError] = useState(null)

  const unlock = async () => {
    if (!password || isBusy) return
    setError(null)
    const problem = await onUnlock(password)
    if (!problem) return
    setPassword("")
    setError(problem)
  }

  return (
    <div role="group" aria-label={`Unlock ${file.name}`} className="space-y-3 rounded-sm border border-foreground/30 bg-card p-3">
      <div className="flex items-start gap-2">
        <LockKeyhole className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
        <p className="min-w-0 flex-1 break-words text-sm font-bold">“{file.name}” is locked</p>
        <Button variant="ghost" size="icon" className="-mr-1 -mt-1 h-7 w-7 shrink-0" aria-label={`Leave out ${file.name}`} title="Leave out" disabled={isBusy} onClick={onSkip}><X /></Button>
      </div>
      <p className="text-xs leading-relaxed text-foreground/75">
        For your security, you unlock it once here. The password is not saved, sent, or used again. The PDF you export opens without it.
      </p>
      <div className="space-y-1.5">
        <Label htmlFor={id} className="text-xs">Password of this PDF</Label>
        <div className="flex gap-2">
          <input
            id={id}
            type="password"
            autoFocus={isFirst} // also scrolls it into view
            autoComplete="off"
            value={password}
            aria-invalid={Boolean(error)}
            aria-describedby={`${id}-error`}
            onChange={(e) => setPassword(e.target.value)}
            onKeyDown={(e) => { if (e.key === "Enter") unlock() }}
            className={FIELD_CLASS}
          />
          <Button className="h-9 rounded-sm font-bold" disabled={!password || isBusy} onClick={unlock}>Unlock</Button>
        </div>
        <p id={`${id}-error`} role="status" className="text-xs text-red-700">{error}</p>
      </div>
    </div>
  )
}
