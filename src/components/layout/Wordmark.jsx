import { useRef } from "react"
import { useReducedMotion, useSpring } from "framer-motion"
import * as m from "framer-motion/m"

// Outlines traced from public/logo.png, in that image's pixel coordinates
const LOGO_PATH = [
  "M462.6 214.4C460.8 228.5 451.1 242.5 442.1 253.5C407.5 295.8 365.8 295.1 316.5 297.2L251.2 299C224.9 299.6 202.4 297.9 177.5 308.3C138.2 324.7 108.9 357.5 82.3 389.6C85.7 360.9 100.7 330 117.7 306.7C142.9 271.9 179.7 246.3 222.8 241.2C237.8 239.4 253 240.1 268.2 239.5L354.5 238C370.5 237.7 386.7 238.4 402.4 235.8C423.9 232.3 442.8 222.7 462.6 214.4Z",
  "M475.4 41.5L475.5 100.2L318.5 100.5C298.6 100.5 249.3 98.4 232.7 102.4C222.4 104.8 213.3 111 208.3 120.5C197.8 140.7 203.9 202.4 202.1 228.5C177.7 235.3 156 246.5 136.5 262.8C135.1 251.2 135.8 238.2 135.8 226.1L136.2 164.1C136.5 147.9 135.7 131.3 139.1 115.4C142.2 101 148.3 87.2 157.6 75.6C190.2 35 249.2 41 295.9 41L475.4 41.5Z",
  "M201.5 317.5L202.4 461.5L136.1 461.7L136.1 354.9C155.1 337.8 176.4 323.7 201.5 317.5Z",
  "M512.5 41.5L573.9 41.3L574 461.6L511.8 461.6L512.5 41.5Z",
  "M914.2 307.6C915.3 341.3 904.4 375.1 885.2 402.5C870.4 423.6 850.6 440.5 827.6 452C804.4 463.7 778.2 468.9 752.3 467.2C670.6 462 610.7 394.7 608 314.2C607.1 286.1 614.5 258 627.9 233.4C640.2 210.9 658 191.8 679.6 177.8C703.2 162.4 729.5 155 757.5 153.8C844.7 150.1 911.3 223.2 914.2 307.6Z",
  "M675.2 306.7C674 324.2 678.8 343.2 686.9 358.6C731.6 444.1 843.8 407.6 847 313.5C847.6 295.9 843.3 278.1 835.3 262.5C826.9 246.2 814 232.4 797.7 223.8C784.6 216.8 770.3 213.8 755.5 214.8C707.4 218 678.2 261.9 675.2 306.7Z",
  "M963.5 161.5L1026.4 388.9L1087.4 163.1L1165.6 162.4L1169.8 166.6L1179.1 191.3C1194.7 237 1210.8 282.3 1222.8 329.2L1236.3 388.5L1239.4 391.6L1294.5 162.1L1360 162.2L1346.2 215.6L1321.2 308.4L1287.7 430.3C1285.5 436.2 1282.8 442.4 1278.8 447.4C1266.6 462.6 1246.4 464.1 1228.5 462.5C1211.4 461 1195.9 454.2 1187.3 438.5C1180.6 426.3 1177.8 411.8 1173.7 398.6L1142.2 288.5C1137.7 272.5 1134.8 255 1128.3 239.9L1127.1 241.3L1112.7 292.6L1083.3 395.5C1079.1 409.6 1076.7 425.4 1069.7 438.5C1057.7 460.8 1032.5 468.9 1009 461.2C1000.7 458.5 993.4 454.1 988.3 446.6C980.1 434.6 971.7 401.1 966.8 385.8L933.7 282.5L911.9 217.4C905.6 199.3 898.2 180.8 893.8 162.3L963.5 161.5Z",
  "M1624.3 283.5L1601.6 334.2L1570.1 301.5C1561.2 291 1554 278.9 1546.6 267.4C1526.4 235.6 1507.8 202.9 1490.2 169.7C1484 158 1461.1 111.6 1454.3 104.9L1452.6 103.9L1450.5 461.9L1388.6 462C1386.8 444.6 1387.8 426.3 1387.8 408.7L1387.8 313.7L1388 102.6C1388.3 95.7 1389.4 88.2 1391.4 81.5C1404.3 38.9 1458.6 25.6 1490.5 56.3C1505.4 70.6 1523.3 110.2 1533.2 129.6L1568 197.3C1577.2 214.8 1587.9 231.4 1599.3 247.6C1607.7 259.4 1617.1 271.1 1624.3 283.5Z",
  "M1829.6 461.7L1766.3 461.8L1764.5 102L1762.9 102.8C1758.6 107.4 1745.9 149.6 1742.8 158.5L1697.3 292.6C1683.4 332 1666.5 396.3 1641.8 428.6C1608.1 472.6 1556.8 464.4 1521 428.6C1545.5 424.5 1567.8 422.9 1586.9 404.5C1592 399.6 1596.4 393.7 1599.9 387.5C1608.2 372.5 1614 354.5 1620.3 338.4C1642.2 282.4 1661.7 225.5 1678.9 167.7C1687.1 139.9 1701.4 82.8 1718.9 61.7C1735.3 42.1 1763.6 35.4 1787.6 42.4C1804.8 47.4 1817.7 60.8 1823.8 77.5C1833.5 104.1 1828.4 155.8 1829.6 185.8L1829.6 461.7Z",
  "M1951.2 76.9C1953.1 132.5 1873.2 137.1 1869.2 82.4C1868.5 73.8 1870.6 64.8 1874.9 57.5C1895.7 22.5 1949.8 36.2 1951.2 76.9Z",
  "M1940.9 161.8L1941.4 461.6L1879.6 461.6L1880.1 161.9L1940.9 161.8Z",
  "M2266.5 462L2203.7 461.7L2203.5 328.3C2203.5 310.2 2204.7 291.4 2202.8 273.4C2201.8 263.9 2199.8 254.1 2195.8 245.5C2184.8 221.7 2159.4 210.3 2134.1 212C2119.3 213 2104 217.9 2091.5 226C2048.1 254 2058.4 298.5 2056.5 342.3C2054.8 382.3 2058.4 422.8 2055.8 462.6L1992.6 462.1L1991.5 460.5L1991.8 417.5L1992 369.5L1992.5 286.5C1992.9 280 1994.5 273.3 1997.2 267.3C2005.5 249 2018.8 247 2034.5 238.8C2043.7 234 2052.2 227.3 2059 219.4C2067.4 209.6 2072.1 197.5 2080.1 187.4C2103.8 158 2143.9 149.2 2179.6 156.8C2227.4 167.1 2259.3 197.4 2265.8 246.8C2267.9 262.5 2267.1 278.8 2267.2 294.7L2267.5 348.1L2267.2 416.6C2266.6 431.7 2268.1 447.1 2266.5 462Z",
  "M1993.3 162.1L2055 162.3C2059 210.3 2037.1 226.6 1993.3 235.5L1993.3 162.1Z",
  "M2339.5 59.5L2405.3 59.5C2403.9 85.1 2403 126.9 2395.8 150.5C2385.8 183.5 2357.3 207.6 2323.6 213.9C2310.2 216.3 2295.8 215.8 2282.4 215.2L2282.3 161.4C2293.1 161 2304.9 162.8 2315.3 158.9C2341 149.4 2339.5 117.4 2339.5 95L2339.5 59.5Z",
  "M2476.4 161.4L2476.7 214.7L2405.4 215.5L2403.2 393.8C2425.5 417 2455.8 413.1 2484.5 406.9L2484.6 458.1C2472.4 462 2459.8 464.7 2447.1 465.8C2408.6 469.4 2356 455.2 2344.4 413.5C2339.3 395.1 2340.8 343.4 2340.8 321.8C2340.8 305 2339.1 254.7 2344.2 241.7C2346.7 235.5 2350.7 229.7 2355.1 224.5C2360.6 218 2411.8 163.3 2414.6 162.1C2420.1 159.6 2467.2 161.1 2476.4 161.4Z",
].join("")

const VIEW_BOX = { x: 76, y: 31, width: 2416, height: 443 }

const SWEEP_SECONDS = 7
// Offset that puts the light over the "int" of Mint when motion is reduced
const STILL_OFFSET = 836

const FOLLOW_SPRING = { stiffness: 160, damping: 24 }
const FADE_SPRING = { stiffness: 120, damping: 26 }

/**
 * A band of green light, dark at both ends. It repeats once per logo width, so
 * sliding it by one width loops seamlessly: as it leaves the right, it enters the left.
 */
function SweepGradient({ id, opacity, still }) {
  return (
    <linearGradient
      id={id}
      gradientUnits="userSpaceOnUse"
      x1={VIEW_BOX.x}
      x2={VIEW_BOX.x + VIEW_BOX.width}
      y1="0"
      y2="0"
      spreadMethod="repeat"
      gradientTransform={`translate(${still ? STILL_OFFSET : 0} 0)`}
    >
      <stop offset="0.15" stopColor="#39FF14" stopOpacity="0" />
      <stop offset="0.4" stopColor="#39FF14" stopOpacity={opacity * 0.8} />
      <stop offset="0.5" stopColor="#39FF14" stopOpacity={opacity} />
      <stop offset="0.6" stopColor="#39FF14" stopOpacity={opacity * 0.8} />
      <stop offset="0.85" stopColor="#39FF14" stopOpacity="0" />
      {!still && (
        <animateTransform
          attributeName="gradientTransform"
          type="translate"
          from="0 0"
          to={`${VIEW_BOX.width} 0`}
          dur={`${SWEEP_SECONDS}s`}
          repeatCount="indefinite"
        />
      )}
    </linearGradient>
  )
}

/**
 * The FlowMint logo as a line drawing, with green light running through it and a
 * brighter spotlight under the pointer.
 */
export default function Wordmark({ className }) {
  const svgRef = useRef(null)
  const still = useReducedMotion()
  const cx = useSpring(0, FOLLOW_SPRING)
  const cy = useSpring(0, FOLLOW_SPRING)
  const spotlight = useSpring(0, FADE_SPRING)

  const toLogoPoint = (event) => {
    const rect = svgRef.current.getBoundingClientRect()
    const scale = VIEW_BOX.width / rect.width
    return [
      VIEW_BOX.x + (event.clientX - rect.left) * scale,
      VIEW_BOX.y + (event.clientY - rect.top) * scale,
    ]
  }

  const showSpotlight = (event) => {
    if (still || event.pointerType === "touch") return
    // Appear where the pointer enters instead of flying in from the last spot
    const [x, y] = toLogoPoint(event)
    cx.jump(x)
    cy.jump(y)
    spotlight.set(1)
  }

  const moveSpotlight = (event) => {
    if (still || event.pointerType === "touch") return
    const [x, y] = toLogoPoint(event)
    cx.set(x)
    cy.set(y)
  }

  return (
    <svg
      ref={svgRef}
      viewBox={`${VIEW_BOX.x} ${VIEW_BOX.y} ${VIEW_BOX.width} ${VIEW_BOX.height}`}
      fill="none"
      aria-hidden="true"
      className={className}
      onPointerEnter={showSpotlight}
      onPointerMove={moveSpotlight}
      onPointerLeave={() => spotlight.set(0)}
    >
      <defs>
        <linearGradient id="wordmark-shade" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#ffffff" stopOpacity="0.05" />
          <stop offset="1" stopColor="#ffffff" stopOpacity="0" />
        </linearGradient>
        <SweepGradient id="wordmark-glow" opacity={0.16} still={still} />
        <SweepGradient id="wordmark-line" opacity={1} still={still} />
        <m.radialGradient id="wordmark-spot-glow" gradientUnits="userSpaceOnUse" cx={cx} cy={cy} r="420">
          <stop offset="0" stopColor="#39FF14" stopOpacity="0.6" />
          <stop offset="1" stopColor="#39FF14" stopOpacity="0" />
        </m.radialGradient>
        <m.radialGradient id="wordmark-spot-line" gradientUnits="userSpaceOnUse" cx={cx} cy={cy} r="480">
          <stop offset="0" stopColor="#ffffff" />
          <stop offset="0.4" stopColor="#a6ff96" stopOpacity="0.9" />
          <stop offset="1" stopColor="#39FF14" stopOpacity="0" />
        </m.radialGradient>
      </defs>

      {/* Catches the pointer in the gaps between letters */}
      <rect {...VIEW_BOX} fill="transparent" />

      <g strokeWidth="1.25" strokeLinejoin="round" fillRule="evenodd">
        <path d={LOGO_PATH} fill="url(#wordmark-shade)" stroke="#ffffff" strokeOpacity="0.22" vectorEffect="non-scaling-stroke" />
        <path d={LOGO_PATH} fill="url(#wordmark-glow)" stroke="url(#wordmark-line)" vectorEffect="non-scaling-stroke" />
        <m.path d={LOGO_PATH} fill="url(#wordmark-spot-glow)" stroke="url(#wordmark-spot-line)" strokeWidth="1.75" vectorEffect="non-scaling-stroke" style={{ opacity: spotlight }} />
      </g>
    </svg>
  )
}
