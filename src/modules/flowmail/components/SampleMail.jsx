const PEOPLE = [
  { className: "rotate-6 translate-x-[12%] -translate-y-[12%]", width: 62 },
  { className: "rotate-1 translate-x-[2%]", width: 84 },
  { className: "-rotate-3 -translate-x-[8%] translate-y-[12%]", width: 72, isFront: true },
]

/** Picture for the FlowMail card: one email for each person, with a file. */
export default function SampleMail() {
  return (
    <div className="relative aspect-[3/2] w-full max-w-[270px]" aria-hidden="true">
      {PEOPLE.map(({ className, width, isFront }) => (
        <svg key={width} viewBox="0 0 300 200" className={`absolute inset-0 border border-foreground/20 bg-white shadow-lg ${className}`}>
          <circle cx="38" cy="38" r="16" fill={isFront ? "hsl(111 100% 54%)" : "#e4e4e0"} />
          <rect x="68" y="25" width={width} height="9" fill="#1a1a1a" />
          <rect x="68" y="42" width="120" height="6" fill="#1a1a1a" fillOpacity="0.25" />
          <path d="M22 72H278" stroke="#1a1a1a" strokeOpacity="0.15" />
          <rect x="22" y="88" width="230" height="6" fill="#1a1a1a" fillOpacity="0.25" />
          <rect x="22" y="104" width="190" height="6" fill="#1a1a1a" fillOpacity="0.25" />
          <rect x="22" y="138" width="116" height="38" fill="hsl(111 100% 54%)" fillOpacity="0.15" stroke="#1a1a1a" strokeOpacity="0.3" />
          <path d="M34 147H48L54 153V168H34Z" fill="white" stroke="#1a1a1a" strokeWidth="2" />
          <rect x="66" y="149" width="58" height="6" fill="#1a1a1a" />
          <rect x="66" y="160" width="34" height="5" fill="#1a1a1a" fillOpacity="0.3" />
        </svg>
      ))}
    </div>
  )
}
