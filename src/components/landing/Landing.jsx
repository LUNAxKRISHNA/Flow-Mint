import { Link, useNavigate } from "react-router-dom";
import { scrollBehavior } from "@/shared/page/scrollBehavior";
import * as m from "framer-motion/m";
import { BlueprintReveal, SectionReveal, ItemReveal, StaggerContainer, StaggerItem } from "./ScrollReveal";

// --- SplashSection.jsx ---
export function SplashSection() {
  const scrollToNext = () => {
    document.getElementById("hero")?.scrollIntoView({ behavior: scrollBehavior() })
  }

  return (
    <section className="relative h-screen w-full flex items-center justify-center overflow-hidden system-grid bg-background">
      {/* Decorative Curved SVG Lines */}
      <svg className="absolute inset-0 w-full h-full pointer-events-none opacity-20" viewBox="0 0 1440 900" fill="none" preserveAspectRatio="xMidYMid slice">
        <path d="M -100 200 C 300 200 400 800 800 800 C 1200 800 1300 100 1600 100" stroke="var(--foreground)" strokeWidth="1" />
        <path d="M 200 -100 C 200 300 1000 400 1000 800 C 1000 1200 1200 1300 1200 1600" stroke="var(--foreground)" strokeWidth="1" />
        <path d="M -50 600 C 400 500 600 100 1000 -50" stroke="var(--foreground)" strokeWidth="0.5" />
      </svg>

      {/* Grid lines crosshairs */}
      <div className="absolute top-0 bottom-0 left-1/3 w-px bg-border/20 pointer-events-none" />
      <div className="absolute top-0 bottom-0 right-1/3 w-px bg-border/20 pointer-events-none" />
      <div className="absolute left-0 right-0 top-1/3 h-px bg-border/20 pointer-events-none" />
      <div className="absolute left-0 right-0 bottom-1/3 h-px bg-border/20 pointer-events-none" />

      {/* Edge Squares */}
      <div className="absolute top-0 left-1/2 -translate-x-1/2 w-2 h-2 bg-border/40" />
      <div className="absolute bottom-0 left-1/2 -translate-x-1/2 w-2 h-2 bg-border/40" />
      <div className="absolute left-0 top-1/2 -translate-y-1/2 w-2 h-2 bg-border/40" />
      <div className="absolute right-0 top-1/2 -translate-y-1/2 w-2 h-2 bg-border/40" />

      {/* Corner Texts */}
      <div className="absolute bottom-6 left-8">
        <span className="mono-label text-foreground/65 tracking-[0.2em]">.-.. ..- -. .-</span>
      </div>
      <div className="absolute bottom-6 right-8 flex flex-col items-end gap-1">
        <span className="mono-label text-foreground/65 tracking-[0.2em]">FLOW_MINT // 2026</span>
      </div>
      {/* Decorative Dot Matrix Top Left */}
      <div className="absolute top-32 left-32 grid-cols-6 gap-3 opacity-20 pointer-events-none hidden md:grid">
        {[...Array(24)].map((_, i) => (
          <div key={i} className="w-1 h-1 rounded-full bg-foreground" />
        ))}
      </div>

      {/* Main Center Content */}
      <div className="relative z-10 flex flex-col items-center">
        {/* Logo container */}
        <div className="relative group">
          {/* Localized Scanning Effect specifically for the logo area */}
          <div className="absolute inset-x-[-20%] h-[2px] bg-primary/30 blur-[2px] z-20 pointer-events-none animate-[scanPulse_4s_ease-in-out_infinite]" />

          {/* Background blurred outline text effect based on the reference */}
          <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 text-[3rem] xs:text-[4.5rem] md:text-[14rem] font-bold text-transparent opacity-[0.03] pointer-events-none select-none tracking-tighter"
            style={{ WebkitTextStroke: "2px var(--foreground)" }}>
            FlowMint
          </div>

          {/* SVG Filter for precise offset stroke */}
          <svg width="0" height="0" className="absolute">
            <filter id="offset-stroke" x="-20%" y="-20%" width="140%" height="140%">
              <feMorphology in="SourceAlpha" operator="dilate" radius="4" result="OUTER" />
              <feMorphology in="SourceAlpha" operator="dilate" radius="3" result="INNER" />
              <feComposite in="OUTER" in2="INNER" operator="out" result="STROKE" />

              {/* Static base stroke */}
              <feFlood floodColor="var(--foreground)" floodOpacity="0.15" result="BASE_COLOR" />
              <feComposite in="BASE_COLOR" in2="STROKE" operator="in" result="BASE_STROKE" />

              {/* Add a subtle glow/shine to the stroke that feels like it reacts to scanning */}
              <feGaussianBlur in="STROKE" stdDeviation="1" result="STROKE_BLUR" />
              <feFlood floodColor="hsl(var(--primary))" floodOpacity="0.1" result="GLOW_COLOR" />
              <feComposite in="GLOW_COLOR" in2="STROKE_BLUR" operator="in" result="STROKE_GLOW" />

              <feMerge>
                <feMergeNode in="BASE_STROKE" />
                <feMergeNode in="STROKE_GLOW" />
                <feMergeNode in="SourceGraphic" />
              </feMerge>
            </filter>
          </svg>

          <img
            src="/logo.png"
            alt="FlowMint Logo"
            className="relative h-20 md:h-32 lg:h-40 w-auto object-contain z-10"
            style={{
              filter: "url(#offset-stroke)"
            }}
          />
        </div>

        <p className="mt-8 text-foreground/70 text-lg md:text-xl tracking-wide font-medium relative z-10 flex flex-col items-center gap-2">
          <span><i>Modular Creative System</i> <span className="text-foreground/65">(v1.0.0)</span></span>        </p>
      </div>

      {/* Scroll indicator (optional, at bottom center) */}
      <button
        onClick={scrollToNext}
        aria-label="Scroll down"
        className="absolute bottom-8 left-1/2 -translate-x-1/2 px-5 opacity-50 hover:opacity-100 transition-opacity flex flex-col items-center gap-2"
      >
        <span className="w-px h-12 bg-gradient-to-b from-transparent via-foreground/50 to-transparent" />
      </button>
    </section>
  )
}

// --- HeroSection.jsx ---
export function HeroSection() {
  const navigate = useNavigate()

  return (
    <section className="relative min-h-screen flex items-center overflow-hidden system-grid-dark bg-foreground">
      {/* Background glow blob */}
      <div className="absolute top-1/3 left-1/4 w-96 h-96 bg-primary/10 blur-[120px] rounded-full pointer-events-none" />
      <div className="absolute bottom-1/4 right-1/4 w-64 h-64 bg-primary/5 blur-[80px] rounded-full pointer-events-none" />

      {/* Scanning line */}
      <div className="scan-line" />

      {/* Corner coord markers */}
      <span className="absolute bottom-8 left-6 coord-label" style={{ color: "hsl(var(--primary) / 0.3)" }}>.-.. ..- -. .-</span>

      <div className="w-full max-w-[1400px] mx-auto px-4 md:px-8 pt-24 pb-12 md:pt-28 md:pb-16 grid grid-cols-1 xl:grid-cols-[auto_1px_minmax(0,1fr)] gap-0 items-center">

        {/* ── Left: Editorial Typography ─────────────────────────── */}
        <div className="pr-0 xl:pr-16 py-8">
          {/* Giant editorial heading — fragmented layout */}
          <h1 className="mb-8">
            <span className="block overflow-hidden">
              <m.span
                className="block editorial-heading text-[32px] xs:text-[40px] sm:text-[52px] md:text-[96px] xl:text-[88px] 2xl:text-[108px] text-white leading-none"
                initial={{ y: "110%", opacity: 0 }}
                animate={{ y: "0%", opacity: 1 }}
                transition={{ duration: 0.8, ease: [0.16, 1, 0.3, 1], delay: 0.1 }}
              >
                CREATIVE
              </m.span>
            </span>
            <span className="block overflow-hidden pl-4 xs:pl-6 md:pl-16">
              <m.span
                className="block editorial-heading text-[32px] xs:text-[40px] sm:text-[52px] md:text-[96px] xl:text-[88px] 2xl:text-[108px] text-white leading-none"
                initial={{ y: "110%", opacity: 0 }}
                animate={{ y: "0%", opacity: 1 }}
                transition={{ duration: 0.8, ease: [0.16, 1, 0.3, 1], delay: 0.22 }}
              >
                ECO<span style={{ color: "hsl(var(--primary))" }}>SYSTEM</span>
              </m.span>
            </span>
            <span className="block overflow-hidden">
              <m.span
                className="block editorial-heading text-[32px] xs:text-[40px] sm:text-[52px] md:text-[96px] xl:text-[88px] 2xl:text-[108px] text-white/50 leading-none"
                initial={{ y: "110%", opacity: 0 }}
                animate={{ y: "0%", opacity: 1 }}
                transition={{ duration: 0.8, ease: [0.16, 1, 0.3, 1], delay: 0.34 }}
              >
                ORCHESTRATED.
              </m.span>
            </span>
          </h1>

          {/* Sub-tagline */}
          <m.p
            className="text-base text-white/60 max-w-sm leading-relaxed mb-10"
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.7, ease: [0.16, 1, 0.3, 1], delay: 0.5 }}
          >
            Small tools for repetitive document work. They run in your browser, so your files stay on your device. Start with FlowGen, which makes a certificate, badge, or letter for every row of a CSV.
          </m.p>

          {/* CTA row */}
          <m.div
            className="flex items-center gap-4 flex-wrap"
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.7, ease: [0.16, 1, 0.3, 1], delay: 0.62 }}
          >
            <button
              onClick={() => navigate("/flowgen/new")}
              className="group flex items-center gap-2 px-6 py-3 bg-white text-black text-sm font-semibold rounded-sm hover:bg-primary hover:text-black transition-all duration-200 animate-glow-pulse"
            >
              <div className="flex items-center gap-2">
                <span className="w-2 h-2 rounded-full bg-black animate-pulse" />
                <span>Start with FlowGen</span>
              </div>
            </button>
          </m.div>
        </div>

        {/* ── Vertical Divider ───────────────────────────────────── */}
        <div className="hidden xl:block hairline-v self-stretch mx-0" style={{ background: "linear-gradient(180deg, transparent 0%, hsl(var(--primary) / 0.15) 20%, hsl(var(--primary) / 0.15) 80%, transparent 100%)" }} />

        {/* ── Right: Workflow Visualization ─────────────────────── */}
        <m.div
          className="relative pl-0 xl:pl-16 py-8 flex items-center justify-center"
          initial={{ opacity: 0, x: 40 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.9, ease: [0.16, 1, 0.3, 1], delay: 0.4 }}
        >
          <HeroVisualization />
        </m.div>
      </div>

      {/* Bottom hairline */}
      <div className="absolute bottom-0 left-0 right-0 hairline" style={{ background: "hsl(var(--primary) / 0.15)" }} />
    </section>
  )
}

function HeroVisualization() {
  return (
    <div aria-hidden="true" className="relative w-full max-w-[480px] min-h-[400px] md:h-[520px] flex flex-col md:block items-center gap-6 py-8 md:py-0">

      {/* Background grid panel (Desktop only or adjusted for mobile) */}
      <div className="absolute inset-0 system-grid-dark rounded-sm border border-white/5 hidden md:block" />

      {/* Node: Template */}
      <div className="relative md:absolute md:top-12 md:left-0 animate-node-float w-full max-w-[260px] md:max-w-none md:w-auto" style={{ animationDelay: "0s" }}>
        <div className="sys-node corner-marks rounded-sm px-4 py-3 w-full md:w-52 bg-zinc-900/60 border-white/5 backdrop-blur-xl hover:border-primary/30 transition-all">
          <div className="flex items-center gap-2 mb-2">
            <div className="w-2 h-2 bg-primary rounded-full" />
            <span className="mono-label text-white/60">TEMPLATE</span>
          </div>
          <p className="text-sm font-semibold text-white">certificate.png</p>
          <div className="mt-2 space-y-1">
            {["{{name}}", "{{date}}", "{{score}}"].map(p => (
              <div key={p} className="text-xs font-mono text-primary/70 bg-primary/5 px-2 py-0.5 rounded-sm border border-primary/15">{p}</div>
            ))}
          </div>
          <span className="absolute -bottom-4 left-2 coord-label" style={{ color: "hsl(var(--primary) / 0.2)" }}>[LAYER 0]</span>
        </div>
      </div>

      {/* Node: Data Source */}
      <div className="relative md:absolute md:top-4 md:right-0 animate-node-float-alt w-full max-w-[260px] md:max-w-none md:w-auto" style={{ animationDelay: "0.5s" }}>
        <div className="sys-node corner-marks rounded-sm px-4 py-3 w-full md:w-44 bg-zinc-900/60 border-white/5 backdrop-blur-xl hover:border-primary/30 transition-all">
          <div className="flex items-center gap-2 mb-2">
            <div className="w-2 h-2 bg-blue-400 rounded-full" />
            <span className="mono-label text-white/60">DATA</span>
          </div>
          <p className="text-sm font-semibold text-white">students.csv</p>
          <div className="mt-2 space-y-1">
            {[["Name", "Alice"], ["Date", "12 Jan"], ["Score", "98.4"]].map(([k, v]) => (
              <div key={k} className="flex justify-between text-xs">
                <span className="text-white/60">{k}</span>
                <span className="font-medium text-white/70">{v}</span>
              </div>
            ))}
          </div>
          <div className="mt-2 text-xs text-white/60">150 rows in total</div>
        </div>
      </div>

      {/* Node: Mapping Engine */}
      <div className="relative md:absolute md:top-1/2 md:-translate-y-1/2 md:left-1/2 md:-translate-x-1/2 animate-node-float w-full max-w-[260px] md:max-w-none md:w-auto" style={{ animationDelay: "1s" }}>
        <div className="sys-node corner-marks rounded-sm px-5 py-4 w-full md:w-48 text-center bg-zinc-900/60 border-primary/20 backdrop-blur-xl hover:border-primary/50 transition-all" style={{ borderColor: "hsl(var(--primary) / 0.3)" }}>
          <div className="flex items-center justify-center gap-2 mb-2">
            <span className="status-pulse" />
            <span className="mono-label text-primary/70">COLUMNS</span>
          </div>
          <p className="text-xs text-white/50">Matched by name</p>
          <div className="mt-3 h-1.5 bg-white/10 rounded-full overflow-hidden">
            <div className="h-full bg-primary rounded-full w-full animate-glow-pulse" />
          </div>
          <p className="text-xs text-white/60 mt-1">3 of 3 fields</p>
        </div>
      </div>

      {/* Node: Output */}
      <div className="relative md:absolute md:bottom-9 md:right-[-30px] animate-node-float-alt w-full max-w-[260px] md:max-w-none md:w-auto" style={{ animationDelay: "0.8s" }}>
        <div className="sys-node corner-marks rounded-sm px-4 py-3 w-full md:w-44 bg-zinc-900/60 border-white/5 backdrop-blur-xl hover:border-primary/30 transition-all">
          <div className="flex items-center gap-2 mb-2">
            <div className="w-2 h-2 bg-orange-400 rounded-full" />
            <span className="mono-label text-white/60">OUTPUT</span>
          </div>
          <p className="text-sm font-semibold text-white">150 PDFs</p>
          <p className="text-xs text-white/60 mt-1">In one ZIP</p>
          <div className="mt-2 flex gap-1">
            {[...Array(5)].map((_, i) => (
              <div key={i} className="flex-1 h-1 bg-primary/30 rounded-full" />
            ))}
          </div>
        </div>
      </div>

      {/* Node: Status indicator bottom left */}
      <div className="relative md:absolute md:bottom-10 md:left-0 animate-node-float w-full max-w-[260px] md:max-w-none md:w-auto" style={{ animationDelay: "1.5s" }}>
        <div className="sys-node rounded-sm px-3 py-2 text-xs bg-zinc-900/60 border-white/5 backdrop-blur-xl hover:border-primary/30 transition-all flex items-center justify-center md:justify-start">
          <span className="mono-label text-white/60">FILES:</span>
          <span className="text-white/70 ml-2">stay on your device</span>
        </div>
      </div>

      {/* SVG Connection lines (Desktop only) */}
      <svg className="absolute inset-0 w-full h-full pointer-events-none hidden md:block" viewBox="0 0 480 520" fill="none">
        {/* Template → Engine */}
        <path d="M 200 90 Q 240 90 240 240" stroke="hsl(var(--primary) / 0.35)" strokeWidth="1" className="flow-path" />
        {/* Data → Engine */}
        <path d="M 290 110 Q 290 200 280 240" stroke="hsl(var(--primary) / 0.25)" strokeWidth="1" className="flow-path" />
        {/* Engine → Output */}
        <path d="M 280 280 Q 340 300 340 380" stroke="hsl(var(--primary) / 0.35)" strokeWidth="1" className="flow-path" />
        {/* Decorative lines */}
        <line x1="0" y1="480" x2="480" y2="480" stroke="hsl(var(--foreground) / 0.06)" strokeWidth="1" />
        <line x1="0" y1="40" x2="480" y2="40" stroke="hsl(var(--foreground) / 0.06)" strokeWidth="1" />
        {/* Arrowhead at output */}
        <polygon points="342,375 339,370 345,370" fill="hsl(var(--primary) / 0.5)" />
      </svg>

      {/* Corner coordinate labels */}
      <span className="absolute top-2 left-2 coord-label" style={{ color: "hsl(var(--primary) / 0.2)" }}>[0,0]</span>
      <span className="absolute top-2 right-2 coord-label" style={{ color: "hsl(var(--primary) / 0.2)" }}>[480,0]</span>
      <span className="absolute bottom-2 left-2 coord-label" style={{ color: "hsl(var(--primary) / 0.2)" }}>[0,520]</span>
      <span className="absolute bottom-2 right-2 coord-label" style={{ color: "hsl(var(--primary) / 0.2)" }}>[480,520]</span>
    </div>
  )
}

// --- WorkflowSection.jsx ---
const WORKFLOW_NODES = [
  {
    id: "upload",
    label: "01 — UPLOAD TEMPLATE",
    title: "Your design",
    desc: "Drop in an image, or a PDF. The first page becomes your template.",
    icon: (
      <svg width="20" height="20" viewBox="0 0 20 20" fill="none">
        <rect x="3" y="3" width="14" height="14" rx="1" stroke="currentColor" strokeWidth="1.2" />
        <path d="M10 7v6M7 10l3-3 3 3" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    ),
    coord: "[X:01 / Y:01]",
    meta: "FORMAT: PNG, JPG, WEBP, PDF",
    col: 1, row: 1,
  },
  {
    id: "placeholder",
    label: "02 — ADD FIELDS",
    title: "Text fields",
    desc: "Place a field such as {{Name}} wherever text changes, then set its font, size, and colour.",
    icon: (
      <svg width="20" height="20" viewBox="0 0 20 20" fill="none">
        <path d="M5 10h10M8 7l-3 3 3 3" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round" />
        <rect x="2" y="4" width="16" height="12" rx="1" stroke="currentColor" strokeWidth="1.2" />
      </svg>
    ),
    coord: "[X:02 / Y:01]",
    meta: "STYLE: 12 FONTS",
    col: 2, row: 1,
  },
  {
    id: "spreadsheet",
    label: "03 — ADD YOUR DATA",
    title: "Matching columns",
    desc: "Add a CSV file. Columns are matched to fields by name, and you can change any of them.",
    icon: (
      <svg width="20" height="20" viewBox="0 0 20 20" fill="none">
        <rect x="2" y="4" width="16" height="12" rx="1" stroke="currentColor" strokeWidth="1.2" />
        <path d="M2 8h16M8 4v12" stroke="currentColor" strokeWidth="1.2" />
      </svg>
    ),
    coord: "[X:02 / Y:02]",
    meta: "INPUT: CSV",
    col: 2, row: 2,
  },
  {
    id: "generate",
    label: "04 — EXPORT",
    title: "One file per row",
    desc: "Preview any row, then download a finished document for every row, up to 500 at a time.",
    icon: (
      <svg width="20" height="20" viewBox="0 0 20 20" fill="none">
        <path d="M5 10l3 3 7-7" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
        <circle cx="10" cy="10" r="8" stroke="currentColor" strokeWidth="1.2" />
      </svg>
    ),
    coord: "[X:01 / Y:02]",
    meta: "OUTPUT: PDF, PNG",
    col: 1, row: 2,
  },
]

export function WorkflowSection() {
  return (
    <section id="workflow" className="relative py-16 md:py-32 overflow-hidden">
      {/* Subtle background */}
      <div className="absolute inset-0 system-grid-fine" />
      <div className="absolute top-0 left-0 right-0 hairline" />
      <div className="absolute bottom-0 left-0 right-0 hairline" />

      {/* Top label */}
      <BlueprintReveal className="relative max-w-[1400px] mx-auto px-4 md:px-8 mb-16" delay={0}>
        <div className="flex items-end justify-between">
          <div>
            <span className="mono-label text-foreground/65 block mb-3">HOW FLOWGEN WORKS</span>
            <h2 className="editorial-heading text-3xl xs:text-4xl md:text-[72px] leading-none xs:leading-none text-foreground">
              BULK ENGINE<br />
              <span style={{ color: "hsl(var(--primary))" }}>ARCHITECTURE.</span>
            </h2>
          </div>
          <div className="hidden md:block text-right">
            <span className="mono-label text-foreground/65 block mt-1">4 STEPS</span>
          </div>
        </div>
        <div className="hairline mt-8" />
      </BlueprintReveal>

      {/* Pipeline grid */}
      <div className="relative max-w-[1400px] mx-auto px-4 md:px-8">
        <div className="grid grid-cols-1 xl:grid-cols-[auto_1px_380px] gap-12 items-stretch">

          {/* Left: Workflow Grid */}
          <div className="relative max-w-3xl">
            <StaggerContainer className="flex overflow-x-auto snap-x snap-mandatory gap-6 md:grid md:grid-cols-2 md:gap-10 relative z-10 pb-8 md:pb-0 hide-scrollbar" delay={0.15} stagger={0.12}>
              {/* Row 1 */}
              <StaggerItem className="snap-center min-w-[85vw] sm:min-w-[320px] md:min-w-0"><WorkflowNode node={WORKFLOW_NODES[0]} delay="0s" /></StaggerItem>
              <StaggerItem className="snap-center min-w-[85vw] sm:min-w-[320px] md:min-w-0"><WorkflowNode node={WORKFLOW_NODES[1]} delay="0s" /></StaggerItem>
              {/* Row 2 — reversed for flow effect */}
              <StaggerItem className="snap-center min-w-[85vw] sm:min-w-[320px] md:min-w-0"><WorkflowNode node={WORKFLOW_NODES[3]} delay="0s" /></StaggerItem>
              <StaggerItem className="snap-center min-w-[85vw] sm:min-w-[320px] md:min-w-0"><WorkflowNode node={WORKFLOW_NODES[2]} delay="0s" /></StaggerItem>
            </StaggerContainer>

            {/* SVG Flow Paths (layered over grid) */}
            <svg
              className="absolute inset-0 pointer-events-none w-full h-full hidden md:block"
              viewBox="0 0 720 440"
              fill="none"
            >
              {/* Upload → Placeholder (horizontal top) */}
              <path d="M 345 105 L 375 105" stroke="hsl(var(--primary) / 0.4)" strokeWidth="1.2" className="flow-path" markerEnd="url(#arrow)" />
              {/* Placeholder → Spreadsheet (vertical right) */}
              <path d="M 540 205 L 540 235" stroke="hsl(var(--primary) / 0.4)" strokeWidth="1.2" className="flow-path" markerEnd="url(#arrow)" />
              {/* Spreadsheet → Generate (horizontal bottom) */}
              <path d="M 375 340 L 345 340" stroke="hsl(var(--primary) / 0.4)" strokeWidth="1.2" className="flow-path" markerEnd="url(#arrow)" />
              {/* Generate → (loop back up, decorative) */}
              <path d="M 180 235 L 180 205" stroke="hsl(var(--primary) / 0.15)" strokeWidth="1" strokeDasharray="4 6" />

              <defs>
                <marker id="arrow" markerWidth="6" markerHeight="6" refX="3" refY="3" orient="auto">
                  <path d="M0,0 L0,6 L6,3 z" fill="hsl(var(--primary) / 0.6)" />
                </marker>
              </defs>
            </svg>
          </div>

          {/* Vertical Divider */}
          <div className="hidden xl:block hairline-v" />

          {/* Right: facts */}
          <ItemReveal direction="left" delay={0.3}>
            <WorkflowFacts />
          </ItemReveal>

        </div>
      </div>
    </section>
  )
}

function WorkflowNode({ node, delay }) {
  return (
    <div
      className="relative sys-node corner-marks rounded-sm p-6 group bg-white/80"
      style={{ animationDelay: delay }}
    >
      {/* Top row */}
      <div className="flex items-start justify-between mb-4">
        <div className="text-foreground/65 group-hover:text-foreground transition-colors">
          {node.icon}
        </div>
        <span className="coord-label" aria-hidden="true">{node.coord}</span>
      </div>

      {/* Label */}
      <span className="mono-label text-foreground/65 block mb-2">{node.label}</span>

      {/* Title */}
      <h3 className="text-lg font-bold text-foreground mb-2 leading-tight">{node.title}</h3>

      {/* Description */}
      <p className="text-sm text-foreground/65 leading-relaxed">{node.desc}</p>

      {/* Bottom meta */}
      <div className="mt-4 pt-4 border-t border-border/10">
        <span className="meta-label">{node.meta}</span>
      </div>

      {/* Hover glow overlay */}
      <div className="absolute inset-0 rounded-sm opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none"
        style={{ background: "radial-gradient(circle at 20% 20%, hsl(var(--primary) / 0.04) 0%, transparent 70%)" }}
      />
    </div>
  )
}

// --- EditorPreviewSection.jsx ---
export function EditorPreviewSection() {
  return (
    <section id="editor-preview" className="relative py-16 md:py-32 overflow-hidden bg-foreground">
      {/* Dark grid background */}
      <div className="absolute inset-0 system-grid-dark" />
      {/* Glow blob */}
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[400px] rounded-full pointer-events-none"
        style={{ background: "radial-gradient(ellipse, hsl(var(--primary) / 0.08) 0%, transparent 70%)" }}
      />
      <div className="absolute top-0 left-0 right-0" style={{ height: 1, background: "hsl(var(--primary) / 0.15)" }} />
      <div className="absolute bottom-0 left-0 right-0" style={{ height: 1, background: "hsl(var(--primary) / 0.15)" }} />

      {/* Scan line on dark bg */}
      <div className="scan-line" />

      <div className="relative max-w-[1400px] mx-auto px-4 md:px-8">
        {/* Section heading */}
        <BlueprintReveal className="mb-14" delay={0}>
          <h2 className="editorial-heading text-3xl xs:text-4xl md:text-[72px] leading-none xs:leading-none text-white">
            FUTURISTIC<br />
            <span style={{ color: "hsl(var(--primary))" }}>WORKSPACE.</span>
          </h2>
          <p className="text-sm mt-4 max-w-sm leading-relaxed" style={{ color: "rgba(255,255,255,0.7)" }}>
            Drag fields into place on your own design, and check a real row before you export.
          </p>
        </BlueprintReveal>

        {/* Editor UI mockup */}
        <SectionReveal delay={0.3}>
          <div aria-hidden="true" className="relative rounded-sm overflow-hidden border" style={{ borderColor: "hsl(var(--primary) / 0.15)", background: "rgba(255,255,255,0.03)", backdropFilter: "blur(4px)" }}>

            {/* Editor top bar */}
            <div className="flex items-center justify-between px-5 py-3 border-b" style={{ borderColor: "hsl(var(--primary) / 0.1)", background: "rgba(255,255,255,0.04)" }}>
              <div className="flex items-center gap-3">
                <div className="flex gap-1.5">
                  <div className="w-2.5 h-2.5 rounded-full" style={{ background: "rgba(255,255,255,0.15)" }} />
                  <div className="w-2.5 h-2.5 rounded-full" style={{ background: "rgba(255,255,255,0.15)" }} />
                  <div className="w-2.5 h-2.5 rounded-full" style={{ background: "hsl(var(--primary) / 0.4)" }} />
                </div>
                <span className="mono-label" style={{ color: "rgba(255,255,255,0.55)" }}>FLOWMINT EDITOR — certificate.png</span>
              </div>
              <div className="flex items-center gap-4">
                <span className="mono-label" style={{ color: "hsl(var(--primary) / 0.85)" }}>SAVED</span>
                <span className="mono-label" style={{ color: "rgba(255,255,255,0.55)" }}>PDF · GENERATE</span>
              </div>
            </div>

            {/* Editor body */}
            <div className="flex" style={{ minHeight: 420 }}>

              {/* Left: tools */}
              <div className="hidden lg:block w-48 border-r flex-shrink-0 px-4 py-4" style={{ borderColor: "hsl(var(--primary) / 0.08)", background: "rgba(0,0,0,0.2)" }}>
                <span className="mono-label block mb-4" style={{ color: "rgba(255,255,255,0.55)" }}>TOOLS</span>
                {[
                  { label: "Add text field", active: true },
                  { label: "Upload CSV", active: false },
                  { label: "Undo", active: false },
                  { label: "Redo", active: false },
                  { label: "Zoom", active: false },
                ].map((layer, i) => (
                  <div key={i} className="flex items-center gap-2 px-2 py-1.5 rounded-sm mb-1"
                    style={{ background: layer.active ? "hsl(var(--primary) / 0.08)" : "transparent", borderLeft: layer.active ? "2px solid hsl(var(--primary))" : "2px solid transparent" }}>
                    <div className="w-1.5 h-1.5 rounded-full flex-shrink-0" style={{ background: layer.active ? "hsl(var(--primary))" : "rgba(255,255,255,0.15)" }} />
                    <span className="text-xs" style={{ color: layer.active ? "hsl(var(--primary) / 0.9)" : "rgba(255,255,255,0.55)", fontFamily: "Space Grotesk" }}>{layer.label}</span>
                  </div>
                ))}
              </div>

              {/* Center: Canvas */}
              <div className="flex-1 flex items-center justify-center p-8 relative" style={{ background: "rgba(0,0,0,0.1)" }}>
                {/* Alignment grid */}
                <div className="absolute inset-0 system-grid-dark" />

                {/* A4 document mock */}
                <div className="relative shadow-2xl" style={{ width: 260, height: 360, background: "rgba(255,255,255,0.06)", border: "1px solid rgba(255,255,255,0.1)", borderRadius: 2 }}>
                  {/* Document header */}
                  <div className="absolute top-8 left-8 right-8">
                    <div style={{ height: 2, background: "hsl(var(--primary))", marginBottom: 8, opacity: 0.6 }} />
                    <div style={{ height: 8, background: "rgba(255,255,255,0.12)", borderRadius: 1, marginBottom: 4 }} />
                    <div style={{ height: 8, background: "rgba(255,255,255,0.06)", borderRadius: 1, width: "60%" }} />
                  </div>

                  {/* Active placeholder zone */}
                  <div className="absolute animate-glow-pulse"
                    style={{ top: 80, left: 24, right: 24, height: 36, border: "1px solid hsl(var(--primary) / 0.6)", borderRadius: 2, background: "hsl(var(--primary) / 0.05)" }}>
                    <span className="absolute top-1/2 left-3 -translate-y-1/2 text-xs" style={{ color: "hsl(var(--primary) / 0.8)", fontFamily: "Space Grotesk", fontSize: 10 }}>{"{{name}}"}</span>
                    {/* Resize handle */}
                    <div className="absolute bottom-1 right-1 w-2 h-2" style={{ border: "1px solid hsl(var(--primary) / 0.5)", borderTop: "none", borderLeft: "none" }} />
                  </div>

                  {/* Other placeholder zones */}
                  {[140, 190].map((top, i) => (
                    <div key={i} className="absolute"
                      style={{ top, left: 24, right: 24, height: 28, border: "1px dashed rgba(255,255,255,0.1)", borderRadius: 2, background: "rgba(255,255,255,0.02)" }}>
                      <span className="absolute top-1/2 left-3 -translate-y-1/2 text-xs" style={{ color: "rgba(255,255,255,0.55)", fontFamily: "Space Grotesk", fontSize: 10 }}>
                        {i === 0 ? "{{date}}" : "{{score}}"}
                      </span>
                    </div>
                  ))}

                  {/* Lines */}
                  {[250, 270, 290, 310, 328].map((top, i) => (
                    <div key={i} className="absolute" style={{ top, left: 24, right: i === 4 ? 80 : 24, height: 4, background: "rgba(255,255,255,0.07)", borderRadius: 1 }} />
                  ))}

                  {/* Corner marks */}
                  <span className="absolute top-1 left-1" style={{ width: 6, height: 6, borderTop: "1px solid hsl(var(--primary) / 0.3)", borderLeft: "1px solid hsl(var(--primary) / 0.3)" }} />
                  <span className="absolute bottom-1 right-1" style={{ width: 6, height: 6, borderBottom: "1px solid hsl(var(--primary) / 0.3)", borderRight: "1px solid hsl(var(--primary) / 0.3)" }} />
                </div>

                {/* Coordinate annotations near document */}
                <span className="absolute top-1/2 -translate-y-1/2 right-12 coord-label" style={{ color: "hsl(var(--primary) / 0.25)", writingMode: "vertical-rl" }}>Y:180px</span>
              </div>

              {/* Right: Properties panel */}
              <div className="hidden lg:block w-52 border-l flex-shrink-0 px-4 py-4" style={{ borderColor: "hsl(var(--primary) / 0.08)", background: "rgba(0,0,0,0.2)" }}>
                <span className="mono-label block mb-4" style={{ color: "rgba(255,255,255,0.55)" }}>INSPECTOR</span>
                {[
                  ["Field", "{{name}}"],
                  ["Font", "Inter"],
                  ["X", "24px"],
                  ["Y", "80px"],
                  ["Width", "212px"],
                  ["Height", "36px"],
                ].map(([k, v]) => (
                  <div key={k} className="flex justify-between items-center py-1.5 border-b" style={{ borderColor: "rgba(255,255,255,0.05)" }}>
                    <span className="text-xs" style={{ color: "rgba(255,255,255,0.55)", fontFamily: "Space Grotesk" }}>{k}</span>
                    <span className="text-xs font-medium" style={{ color: "hsl(var(--primary) / 0.7)", fontFamily: "Space Grotesk" }}>{v}</span>
                  </div>
                ))}
                <div className="mt-4">
                  <span className="mono-label block mb-2" style={{ color: "rgba(255,255,255,0.55)" }}>STYLE</span>
                  <div className="flex gap-2">
                    {["B", "I"].map(s => (
                      <div key={s} className="w-7 h-7 flex items-center justify-center rounded-sm text-xs font-bold"
                        style={{ border: "1px solid rgba(255,255,255,0.1)", color: "rgba(255,255,255,0.55)", fontFamily: "Space Grotesk" }}>{s}</div>
                    ))}
                  </div>
                </div>
              </div>
            </div>

            {/* Bottom status bar */}
            <div className="flex items-center justify-between px-5 py-2 border-t" style={{ borderColor: "hsl(var(--primary) / 0.08)", background: "rgba(0,0,0,0.3)" }}>
              <div className="flex items-center gap-4">
                <span className="mono-label" style={{ color: "hsl(var(--primary) / 0.85)" }}>3 FIELDS</span>
                <span className="mono-label" style={{ color: "rgba(255,255,255,0.55)" }}>ZOOM: 100%</span>
              </div>
              <span className="mono-label" style={{ color: "rgba(255,255,255,0.55)" }}>A4 — 210×297mm</span>
            </div>
          </div>
        </SectionReveal>
      </div>
    </section>
  )
}


const FLOWGEN_FACTS = [
  ["Rows", "Up to 500 in one export"],
  ["Preview", "Drawn by the same code as the export, so it matches"],
  ["Long text", "Gets smaller to fit its box"],
  ["Output", "A ZIP of PDF or PNG files, or a single PDF to print"],
  ["Projects", "Saved in your browser as you work"],
  ["Privacy", "No account, and your files are never uploaded"],
]

function WorkflowFacts() {
  return (
    <div className="sys-node corner-marks p-6 h-full bg-white/80 border-border/10">
      <h3 className="mono-label text-foreground/65">Good to know</h3>
      <dl className="mt-4 divide-y divide-foreground/10">
        {FLOWGEN_FACTS.map(([term, text]) => (
          <div key={term} className="py-3">
            <dt className="text-sm font-bold">{term}</dt>
            <dd className="mt-0.5 text-sm leading-relaxed text-foreground/70">{text}</dd>
          </div>
        ))}
      </dl>
    </div>
  )
}

// --- EcosystemHub.jsx ---
const PLANNED_MODULES = [
  { number: "02", name: "FlowCode", text: "Design QR codes, one at a time or for every row of a CSV." },
  { number: "03", name: "FlowPDF", text: "Put several pages on a sheet for printing, and merge or split PDFs." },
]

export function EcosystemHub() {
  return (
    <section id="ecosystem" className="relative py-16 md:py-32 overflow-hidden bg-background">
      <div className="absolute inset-0 system-grid-fine opacity-50" />
      <div className="absolute top-0 left-0 right-0 hairline" />

      <div className="relative max-w-[1400px] mx-auto px-4 md:px-8">
        {/* Header */}
        <BlueprintReveal delay={0}>
          <div className="flex items-end justify-between mb-16">
            <div>
              <span className="mono-label text-foreground/65 block mb-3">§ THE TOOLS</span>
              <h2 className="editorial-heading text-3xl xs:text-4xl md:text-[72px] leading-none xs:leading-none text-foreground">
                CREATIVE<br />
                <span style={{ color: "hsl(var(--primary))" }}>COLLECTIVE.</span>
              </h2>
            </div>
            <div className="hidden md:block text-right">
              <span className="mono-label text-foreground/65 block">1 TOOL READY</span>
              <span className="mono-label text-foreground/65 block mt-1">MORE ON THE WAY</span>
            </div>
          </div>
          <div className="hairline mb-12" />
        </BlueprintReveal>

        {/* Modules Grid */}
        <StaggerContainer className="flex overflow-x-auto snap-x snap-mandatory gap-4 md:grid md:grid-cols-3 pb-8 md:pb-0 hide-scrollbar" delay={0.1} stagger={0.1}>

          {/* Active Module: FlowGen */}
          <StaggerItem className="snap-center min-w-[85vw] sm:min-w-[320px] md:min-w-0">
            <div className="relative sys-node corner-marks rounded-sm p-6 group flex flex-col justify-between bg-white/80 h-full">
              <div className="flex items-start justify-between mb-8">
                <span className="mono-label text-foreground/65">MODULE 01</span>
                <span className="flex items-center gap-2 mono-label text-foreground/65">
                  <span className="w-2 h-2 rounded-full bg-primary animate-pulse" />
                  READY
                </span>
              </div>
              <div>
                <h3 className="text-2xl font-bold text-foreground mb-3 leading-snug tracking-tight">
                  {/* The link covers the whole card */}
                  <Link to="/flowgen/new" className="after:absolute after:inset-0">FlowGen</Link>
                </h3>
                <p className="text-sm text-foreground/70 leading-relaxed mb-6">Turns one design and a CSV into a finished PDF or PNG for every row.</p>
                <div aria-hidden="true" className="flex items-center gap-2 text-xs font-mono font-bold group-hover:translate-x-1 transition-transform">
                  OPEN <svg width="12" height="12" viewBox="0 0 12 12" fill="none"><path d="M2 6h8M6 2l4 4-4 4" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" /></svg>
                </div>
              </div>
            </div>
          </StaggerItem>

          {PLANNED_MODULES.map(({ number, name, text }) => (
            <StaggerItem key={name} className="snap-center min-w-[85vw] sm:min-w-[320px] md:min-w-0">
              <div className="rounded-sm border border-dashed border-foreground/30 p-6 flex flex-col justify-between bg-white/40 h-full">
                <div className="flex items-start justify-between mb-8 mono-label text-foreground/65">
                  <span>MODULE {number}</span>
                  <span>COMING SOON</span>
                </div>
                <div>
                  <h3 className="text-2xl font-bold text-foreground/70 mb-3 leading-snug tracking-tight">{name}</h3>
                  <p className="text-sm text-foreground/70 leading-relaxed">{text}</p>
                </div>
              </div>
            </StaggerItem>
          ))}

        </StaggerContainer>
      </div>
    </section>
  )
}
