const IMAGES = [
  { colors: ["#142850", "#27496d", "#1a3358", "#0c1b33"], className: "rotate-6 translate-x-[14%] -translate-y-[8%]" },
  { colors: ["#7cc4ea", "#8fc7a4", "#4f9f78", "#1f5c3c"], className: "rotate-1 translate-x-[3%]" },
  { colors: ["#f2a06b", "#8c5a72", "#5b3c60", "#33234d"], className: "-rotate-3 -translate-x-[7%] translate-y-[8%]", isCropped: true },
]

/** Picture for the FlowImage card. */
export default function SampleImages() {
  return (
    <div className="relative aspect-[3/2] w-full max-w-[270px]" aria-hidden="true">
      {IMAGES.map(({ colors: [sky, far, middle, near], className, isCropped }) => (
        <svg key={sky} viewBox="0 0 300 200" className={`absolute inset-0 border-4 border-white bg-white shadow-lg ${className}`}>
          <rect width="300" height="200" fill={sky} />
          <circle cx="178" cy="66" r="20" fill="#fff3c4" />
          <path d="M0 112C50 84 90 128 150 112S250 78 300 104V200H0Z" fill={far} />
          <path d="M0 146C60 112 110 152 170 134S260 122 300 142V200H0Z" fill={middle} />
          <path d="M0 172C50 146 100 186 160 168S250 160 300 178V200H0Z" fill={near} />
          {isCropped && (
            <>
              <path d="M0 0H300V200H0ZM76 3V197H224V3Z" fillRule="evenodd" fill="black" fillOpacity="0.5" />
              <rect x="76" y="3" width="148" height="194" fill="none" stroke="hsl(111 100% 54%)" strokeWidth="5" />
            </>
          )}
        </svg>
      ))}
    </div>
  )
}
