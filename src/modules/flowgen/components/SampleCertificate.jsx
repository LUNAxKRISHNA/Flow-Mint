const GREEN = "hsl(150 45% 24%)"

/** The sample certificate as a drawing, so that it stays sharp at any size. */
export default function SampleCertificate({ name, course, date, id, className, ...props }) {
  // Long names shrink to fit, as they do in FlowGen
  const nameSize = Math.min(64, 1150 / Math.max(name.length, 1))

  return (
    <svg viewBox="0 0 900 637" className={className} {...props}>
      <rect width="900" height="637" fill="#fffefa" />
      <path d="M0 0H150L0 150ZM900 637H750L900 487Z" fill={GREEN} />
      <rect x="24" y="24" width="852" height="589" fill="#fffefa" stroke={GREEN} strokeWidth="3" />
      <rect x="34" y="34" width="832" height="569" fill="none" stroke={GREEN} strokeOpacity="0.35" />
      <g textAnchor="middle" fill="#1a1a1a" fontFamily="'Space Grotesk', sans-serif">
        <text x="450" y="142" fontSize="58" fontWeight="700" fontFamily="'Playfair Display', serif" fill={GREEN}>Certificate</text>
        <text x="450" y="178" fontSize="16" letterSpacing="6" fillOpacity="0.65">OF COMPLETION</text>
        <text x="450" y="236" fontSize="19">This certifies that</text>
        <text x="450" y="312" fontSize={nameSize} fontWeight="700" fontFamily="'Playfair Display', serif">{name}</text>
        <path d="M190 336H710" stroke="#1a1a1a" strokeOpacity="0.3" />
        <text x="450" y="376" fontSize="19">has successfully completed</text>
        <text x="450" y="426" fontSize="32" fontFamily="'Playfair Display', serif">{course}</text>
        <text x="230" y="517" fontSize="19">{date}</text>
        <text x="670" y="517" fontSize="19" fontFamily="'JetBrains Mono', monospace">{id}</text>
        <path d="M130 530H330M570 530H770" stroke="#1a1a1a" strokeOpacity="0.3" />
        <g fontSize="14" letterSpacing="2" fillOpacity="0.65">
          <text x="230" y="554">DATE</text>
          <text x="670" y="554">CERTIFICATE ID</text>
        </g>
      </g>
    </svg>
  )
}
