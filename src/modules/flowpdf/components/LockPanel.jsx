import { useId } from "react"
import { Label } from "@/components/ui/label"
import { Checkbox, FIELD_CLASS, Group } from "@/shared/editor/controls"

/** A password for the exported PDFs. `error` is shown once an export was tried. */
export default function LockPanel({ lock, error, isSplit, onChange }) {
  const id = useId()
  const field = (key, label) => (
    <div className="space-y-1.5">
      <Label htmlFor={`${id}-${key}`} className="text-xs">{label}</Label>
      <input
        id={`${id}-${key}`}
        type="password"
        autoComplete="new-password"
        maxLength={64}
        value={lock[key]}
        aria-invalid={Boolean(error)}
        aria-describedby={`${id}-error`}
        onChange={(e) => onChange({ [key]: e.target.value })}
        className={FIELD_CLASS}
      />
    </div>
  )
  return (
    <Group title="Password">
      <Checkbox label="Lock with a password" checked={lock.isOn} onChange={(isOn) => onChange({ isOn, password: "", repeat: "" })} />
      {lock.isOn && (
        <>
          {field("password", "New password")}
          {field("repeat", "Same password again")}
          <p id={`${id}-error`} role="status" className="text-xs text-red-700">{error}</p>
          <p className="text-xs leading-relaxed text-foreground/70">
            {isSplit ? "Every PDF gets this password. " : ""}FlowMint does not save it. If you forget it, nobody can open the file, so keep a copy without a password.
          </p>
        </>
      )}
    </Group>
  )
}
