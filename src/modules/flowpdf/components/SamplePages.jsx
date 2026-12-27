const PAGES = [
  { title: "Colour basics", color: "#86326f", className: "rotate-[9deg] translate-x-[34%]" },
  { title: "Plan of the day", color: "#2a4f90", className: "rotate-[3deg] translate-x-[8%]" },
  { title: "Workshop", color: "#1f5c3c", className: "-rotate-[4deg] -translate-x-[20%]", isSigned: true },
]

/** Picture for the FlowPDF card. */
export default function SamplePages() {
  return (
    <div className="relative aspect-[210/270] w-[56%] max-w-[170px]" aria-hidden="true">
      {PAGES.map(({ title, color, className, isSigned }) => (
        <svg key={title} viewBox="0 0 210 270" className={`absolute inset-0 border border-foreground/20 bg-white shadow-lg ${className}`}>
          <rect width="210" height="48" fill={color} />
          <text x="16" y="31" fontSize="19" fontWeight="700" fill="white" fontFamily="'Space Grotesk', sans-serif">{title}</text>
          <path d="M16 72H180M16 86H194M16 100H150M16 128H194M16 142H172M16 156H188" stroke="#1a1a1a" strokeOpacity="0.2" strokeWidth="4" />
          {isSigned && (
            <>
              <path d="M34 226C52 196 66 178 72 180C76 190 74 210 78 224M44 211C60 202 80 200 92 206C86 214 102 218 96 224C110 222 114 188 112 184C108 190 108 212 110 224C114 204 122 204 124 222C134 210 142 208 138 218C144 226 160 216 180 216" fill="none" stroke="#1d3f9c" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round" />
              <path d="M28 236H182" stroke="#1a1a1a" strokeOpacity="0.4" strokeWidth="1.5" />
            </>
          )}
        </svg>
      ))}
    </div>
  )
}
