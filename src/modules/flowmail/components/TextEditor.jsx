import { useEffect, useId, useState } from "react"
import { EditorContent, useEditor, useEditorState } from "@tiptap/react"
import StarterKit from "@tiptap/starter-kit"
import TextAlign from "@tiptap/extension-text-align"
import { TextStyleKit } from "@tiptap/extension-text-style"
import { AlignCenter, AlignLeft, AlignRight, Bold, Italic, Link2, List, ListOrdered, Redo2, RemoveFormatting, Strikethrough, Underline, Undo2 } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { BASE_STYLE, FONTS, SIZES } from "../lib/html"

const EXTENSIONS = [
  StarterKit.configure({
    // Only what every email app shows
    blockquote: false, code: false, codeBlock: false, heading: false, horizontalRule: false, trailingNode: false,
    link: { openOnClick: false, defaultProtocol: "https", protocols: ["mailto", "tel"] },
  }),
  TextStyleKit.configure({ backgroundColor: false, lineHeight: false }),
  TextAlign.configure({ types: ["paragraph"], alignments: ["left", "center", "right"] }),
]

const SELECT_CLASS = "h-9 rounded-sm border border-foreground/30 bg-card px-1.5 text-xs"
const DIVIDER = <span aria-hidden="true" className="mx-1 h-5 w-px bg-foreground/20" />

/**
 * A text box with formatting. `value` is HTML and is only read at the start.
 * @param {(editor: Object) => void} props.onReady - Gets the editor, to insert text from outside.
 */
export default function TextEditor({ label, value, onChange, onReady }) {
  const editor = useEditor({
    extensions: EXTENSIONS,
    content: value,
    editorProps: {
      attributes: {
        role: "textbox", "aria-multiline": "true", "aria-label": label,
        class: "mail-text min-h-[200px] max-h-[50dvh] overflow-y-auto p-3 break-words",
      },
    },
    onUpdate: ({ editor }) => onChange(editor.getHTML()),
  })
  useEffect(() => { onReady(editor) }, [editor, onReady])

  return (
    <div className="rounded-sm border border-foreground/30 bg-card">
      <Toolbar editor={editor} />
      <EditorContent editor={editor} style={BASE_STYLE} />
    </div>
  )
}

function Toolbar({ editor }) {
  const id = useId()
  const [link, setLink] = useState(null) // address being typed, or null
  const state = useEditorState({
    editor,
    selector: ({ editor }) => {
      const { fontFamily, fontSize, color } = editor.getAttributes("textStyle")
      return {
        bold: editor.isActive("bold"), italic: editor.isActive("italic"), underline: editor.isActive("underline"), strike: editor.isActive("strike"),
        bullets: editor.isActive("bulletList"), numbers: editor.isActive("orderedList"), link: editor.isActive("link"),
        center: editor.isActive({ textAlign: "center" }), right: editor.isActive({ textAlign: "right" }),
        // The browser may write the quotes of a font differently
        font: Object.keys(FONTS).find((name) => fontFamily?.replace(/["']/g, "").startsWith(name)) ?? "Arial",
        size: Object.keys(SIZES).find((name) => SIZES[name] === fontSize) ?? "Normal",
        color: /^#[0-9a-f]{6}$/i.test(color ?? "") ? color : BASE_STYLE.color,
        canUndo: editor.can().undo(), canRedo: editor.can().redo(),
      }
    },
  })
  const run = (change) => {
    const { storedMarks } = editor.state // formatting chosen for the next letters
    change(editor.chain().focus()).command(({ tr }) => {
      if (storedMarks && !tr.storedMarksSet) tr.setStoredMarks(storedMarks) // aligning would forget it
      return true
    }).run()
  }

  const tool = (name, Icon, change, isActive) => (
    <button
      type="button"
      aria-label={name}
      title={name}
      aria-pressed={isActive}
      onMouseDown={(e) => e.preventDefault()} // keeps the selection in the text
      onClick={() => run(change)}
      className="flex h-9 w-9 items-center justify-center rounded-sm hover:bg-foreground/10 disabled:opacity-40 aria-pressed:bg-primary/30"
    >
      <Icon className="h-4 w-4" aria-hidden="true" />
    </button>
  )

  const saveLink = (e) => {
    e.preventDefault()
    const text = link.trim()
    const href = /^(https?:|mailto:|tel:)/i.test(text) ? text : /^[^\s/@]+@[^\s/@]+$/.test(text) ? `mailto:${text}` : `https://${text}`
    if (!text) run((chain) => chain.extendMarkRange("link").unsetLink())
    else if (editor.state.selection.empty && !state.link) {
      const { from } = editor.state.selection
      const to = from + text.length
      run((chain) => chain.command(({ tr }) => { tr.insertText(text); return true })
        .setTextSelection({ from, to }).setLink({ href }).setTextSelection(to))
    } else run((chain) => chain.extendMarkRange("link").setLink({ href }))
    setLink(null)
  }

  return (
    <div className="border-b border-foreground/20">
      <div role="toolbar" aria-label="Formatting" className="flex flex-wrap items-center gap-y-1 p-1">
        <select aria-label="Font" value={state.font} onChange={(e) => run((chain) => chain.setFontFamily(FONTS[e.target.value]))} className={SELECT_CLASS}>
          {Object.entries(FONTS).map(([name, fontFamily]) => <option key={name} style={{ fontFamily }}>{name}</option>)}
        </select>
        <select aria-label="Size" value={state.size} onChange={(e) => run((chain) => chain.setFontSize(SIZES[e.target.value]))} className={`${SELECT_CLASS} ml-1`}>
          {Object.keys(SIZES).map((name) => <option key={name}>{name}</option>)}
        </select>
        <input
          type="color"
          aria-label="Text colour"
          title="Text colour"
          value={state.color}
          onChange={(e) => editor.chain().setColor(e.target.value).run()} // without focus, which would close the picker
          className="ml-1 h-9 w-9 cursor-pointer rounded-sm border border-foreground/30 bg-card p-1"
        />
        {DIVIDER}
        {tool("Bold", Bold, (chain) => chain.toggleBold(), state.bold)}
        {tool("Italic", Italic, (chain) => chain.toggleItalic(), state.italic)}
        {tool("Underline", Underline, (chain) => chain.toggleUnderline(), state.underline)}
        {tool("Strikethrough", Strikethrough, (chain) => chain.toggleStrike(), state.strike)}
        {DIVIDER}
        {tool("Align left", AlignLeft, (chain) => chain.unsetTextAlign(), !state.center && !state.right)}
        {tool("Align centre", AlignCenter, (chain) => chain.setTextAlign("center"), state.center)}
        {tool("Align right", AlignRight, (chain) => chain.setTextAlign("right"), state.right)}
        {DIVIDER}
        {tool("Bullet list", List, (chain) => chain.toggleBulletList(), state.bullets)}
        {tool("Numbered list", ListOrdered, (chain) => chain.toggleOrderedList(), state.numbers)}
        <button
          type="button"
          aria-label="Link"
          title="Link"
          aria-pressed={state.link}
          aria-expanded={link !== null}
          onClick={() => setLink(link === null ? editor.getAttributes("link").href ?? "" : null)}
          className="flex h-9 w-9 items-center justify-center rounded-sm hover:bg-foreground/10 aria-pressed:bg-primary/30"
        >
          <Link2 className="h-4 w-4" aria-hidden="true" />
        </button>
        {DIVIDER}
        {tool("Clear formatting", RemoveFormatting, (chain) => chain.unsetAllMarks().unsetTextAlign().command(({ tr }) => { tr.setStoredMarks([]); return true }))}
        {tool("Undo", Undo2, (chain) => chain.undo())}
        {tool("Redo", Redo2, (chain) => chain.redo())}
      </div>
      {link !== null && (
        <form onSubmit={saveLink} onKeyDown={(e) => { if (e.key === "Escape") setLink(null) }} className="flex items-center gap-2 border-t border-foreground/15 p-2">
          <label htmlFor={`${id}-link`} className="text-xs font-medium">Link to</label>
          <Input id={`${id}-link`} autoFocus value={link} placeholder="www.example.com" onChange={(e) => setLink(e.target.value)} className="h-9 min-w-0 rounded-sm border-foreground/30 bg-card" />
          <Button type="submit" variant="outline" size="sm">{link.trim() || !state.link ? "Apply" : "Remove"}</Button>
        </form>
      )}
    </div>
  )
}
