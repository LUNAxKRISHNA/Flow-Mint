import SampleCertificate from "./SampleCertificate"

const SHEETS = [
  { name: "Mei Tanaka", course: "Technical Writing", className: "rotate-6 translate-x-[14%]" },
  { name: "Noah Fischer", course: "Motion Graphics", className: "rotate-1 translate-x-[4%]" },
  { name: "Sofia Rossi", course: "Data Analysis Foundations", className: "-rotate-3 -translate-x-[6%]" },
]

/** Picture for the FlowGen card. */
export default function CertificateStack() {
  return (
    <div className="relative w-full max-w-[300px] aspect-[900/637]" aria-hidden="true">
      {SHEETS.map(({ className, ...row }) => (
        <SampleCertificate key={row.name} {...row} date="12 Jan 2026" id="FM-1002" className={`absolute inset-0 shadow-lg ${className}`} />
      ))}
    </div>
  )
}
