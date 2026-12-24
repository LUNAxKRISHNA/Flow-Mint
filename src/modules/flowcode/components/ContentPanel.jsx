import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { CONTENT_TYPES, looksLikeBareLink } from "../lib/content"
import { Checkbox, FIELD_CLASS, Group } from "@/shared/editor/controls"

/** Form for the content of a single code. `onChange(update, group)` gets a function that changes it. */
export default function ContentPanel({ content, error, onChange }) {
  const { type } = content
  const values = content[type]
  const setValue = (key, value) =>
    onChange((prev) => ({ ...prev, [type]: { ...prev[type], [key]: value } }), `${type}-${key}`)

  return (
    <Group title="Content">
      <div className="space-y-1.5">
        <Label htmlFor="content-type" className="text-xs">What the code holds</Label>
        <select
          id="content-type"
          value={type}
          onChange={(e) => { const next = e.target.value; onChange((prev) => ({ ...prev, type: next })) }}
          className={FIELD_CLASS}
        >
          {Object.entries(CONTENT_TYPES).map(([key, { label }]) => <option key={key} value={key}>{label}</option>)}
        </select>
      </div>

      {CONTENT_TYPES[type].fields.filter((field) => !field.hideWhen?.(values)).map((field) => (
        <Field key={`${type}-${field.key}`} id={`content-${field.key}`} field={field} value={values[field.key]} onChange={(value) => setValue(field.key, value)} />
      ))}

      {error && <p role="alert" className="text-xs leading-relaxed text-red-700">{error}</p>}
      {type === "text" && looksLikeBareLink((values.value ?? "").trim()) && (
        <p className="text-xs leading-relaxed text-foreground/75">
          Phones may show this as plain text.{" "}
          <button type="button" className="font-bold underline decoration-primary decoration-2 underline-offset-4" onClick={() => setValue("value", `https://${values.value.trim()}`)}>
            Add https://
          </button>
        </p>
      )}
      <p className="text-xs leading-relaxed text-foreground/70">
        {type === "wifi" && "The password is saved in this browser with the design, and anyone who scans the code can read it. "}
        The content is part of the picture, so a printed code cannot be changed later.
      </p>
    </Group>
  )
}

function Field({ id, field, value, onChange }) {
  const { label, type = "text", options, placeholder } = field
  if (type === "checkbox") return <Checkbox label={label} checked={value ?? false} onChange={onChange} />

  const props = { id, value: value ?? "", placeholder, onChange: (e) => onChange(e.target.value) }
  return (
    <div className="space-y-1.5">
      <Label htmlFor={id} className="text-xs">{label}</Label>
      {options ? (
        <select {...props} className={FIELD_CLASS}>
          {Object.entries(options).map(([key, text]) => <option key={key} value={key}>{text}</option>)}
        </select>
      ) : type === "textarea" ? (
        <textarea {...props} rows={4} className={`${FIELD_CLASS} h-auto resize-y py-2 leading-relaxed placeholder:text-muted-foreground`} />
      ) : (
        <Input {...props} type={type} autoComplete="off" className="h-9 rounded-sm border-foreground/30 bg-card px-2 text-sm" />
      )}
    </div>
  )
}
