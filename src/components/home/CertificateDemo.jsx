import { useEffect, useState } from "react"
import SampleCertificate from "@/modules/flowgen/components/SampleCertificate"

const ROWS = [
  { name: "Aarav Mehta", course: "Introduction to Web Design", date: "12 Jan 2026", id: "FM-1001" },
  { name: "Sofia Rossi", course: "Data Analysis Foundations", date: "12 Jan 2026", id: "FM-1002" },
  { name: "Liam O'Connor", course: "Product Photography", date: "14 Jan 2026", id: "FM-1003" },
]
const OWN = ROWS.length // index of the row that the visitor fills in
const STEP = 1300 // ms

/** A CSV next to the certificate it fills. Visitors can choose a row or type a name. */
export default function CertificateDemo() {
  const [selected, setSelected] = useState(0)
  const [ownName, setOwnName] = useState("")
  const [isTouched, setIsTouched] = useState(false)

  // Go through the rows once to show what they do, then stop
  useEffect(() => {
    if (isTouched || selected === OWN - 1 || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return
    const timer = setTimeout(() => setSelected(selected + 1), STEP)
    return () => clearTimeout(timer)
  }, [isTouched, selected])

  const choose = (index) => {
    setIsTouched(true)
    setSelected(index)
  }

  const row = ROWS[selected] ?? { name: ownName.trim() || "Your name", course: "Typography Essentials", date: "19 Jan 2026", id: "FM-1004" }
  const rowStyle = (index) => `flex h-11 w-full items-center gap-4 border-t border-foreground/10 px-4 text-left text-sm ${selected === index ? "bg-primary/25 font-bold" : "hover:bg-foreground/5"}`

  return (
    <div>
      <div className="relative">
        <div className="absolute inset-0 translate-x-3 translate-y-3 border border-foreground/20 bg-white" aria-hidden="true" />
        <SampleCertificate {...row} role="img" aria-label={`Certificate for ${row.name}, ${row.course}`} className="relative block w-full border border-foreground/20 shadow-xl" />
      </div>
      <div className="relative mx-auto -mt-6 w-[92%] rounded-sm border border-foreground/25 bg-white shadow-xl">
        <p className="flex h-9 items-center justify-between px-4 font-mono text-xs text-foreground/70">
          <span>people.csv</span>
          <span className="truncate pl-4">{row.name}.pdf</span>
        </p>
        {ROWS.map((item, index) => (
          <button key={item.id} type="button" aria-pressed={selected === index} onClick={() => choose(index)} className={rowStyle(index)}>
            <span className="w-2/5 truncate">{item.name}</span>
            <span className="flex-1 truncate font-normal text-foreground/75">{item.course}</span>
          </button>
        ))}
        <label className={`${rowStyle(OWN)} cursor-text`}>
          <span className="sr-only">Try your own name</span>
          <input
            value={ownName}
            maxLength={40}
            placeholder="Type your name to try it"
            onFocus={() => choose(OWN)}
            onChange={(e) => setOwnName(e.target.value)}
            className="h-full w-full bg-transparent placeholder:font-normal placeholder:text-foreground/70"
          />
        </label>
      </div>
    </div>
  )
}
