import { useState } from "react"
import { Link, useLocation, useNavigate } from "react-router-dom"
import { scrollBehavior } from "@/shared/page/scrollBehavior"
import * as m from "framer-motion/m"
import { useScroll, useTransform, AnimatePresence } from "framer-motion"

export default function Navbar() {
  const navigate = useNavigate()
  const { pathname } = useLocation()
  const { scrollY } = useScroll()
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)

  // Navbar subtle background opacity based on scroll
  const bgOpacity = useTransform(scrollY, [0, 100], [0, 1])
  const borderColor = useTransform(scrollY, [0, 100], ["rgba(26,26,26,0)", "rgba(26,26,26,0.08)"])

  return (
    <nav className="fixed top-0 left-0 w-full z-50 pointer-events-none font-['Space_Grotesk']">
      {/* Background layer */}
      <m.div
        className="absolute inset-0 bg-[#f5f5f3]/80 backdrop-blur-[4px] pointer-events-auto"
        style={{ opacity: bgOpacity }}
      />

      {/* Thin horizontal structural divider lines extending across screen */}
      <m.div
        className="absolute bottom-0 left-0 w-full h-[1px]"
        style={{ backgroundColor: borderColor }}
      />
      <div className="absolute bottom-[2px] left-0 w-full h-[1px] bg-gradient-to-r from-transparent via-primary/10 to-transparent opacity-50" />

      {/* Soft grid overlays behind navbar */}
      <div className="absolute inset-0 system-grid-fine opacity-20 pointer-events-none mix-blend-multiply" />

      {/* Main Content Container */}
      <div className="relative h-16 flex items-center justify-between px-6 md:px-12 mx-auto w-full pointer-events-auto">

        {/* Tiny technical markers embedded into navbar edges (Left) */}
        <div className="absolute left-0 top-0 bottom-0 w-6 flex flex-col justify-between py-2 items-center opacity-30 pointer-events-none" aria-hidden="true">
          <span className="w-1 h-[1px] bg-foreground" />
          <span className="text-[10px] rotate-[-90deg] tracking-[0.2em] font-medium text-foreground">NAV</span>
          <span className="w-1 h-[1px] bg-foreground" />
        </div>
        {/* LEFT SIDE: Workspace, Templates (Desktop) */}
        <div className="hidden md:flex items-center gap-10 w-1/3 pl-4">
          <button
            onClick={() => navigate("/flowgen")}
            className="group flex items-center gap-2"
          >
            <span className="text-[10px] font-mono tracking-widest text-foreground/65 group-hover:text-foreground transition-colors">01</span>
            <span className="text-[11px] font-medium tracking-[0.15em] text-foreground uppercase">FlowGen</span>
          </button>
        </div>

        {/* LEFT SIDE: Hamburger / Close Toggle (Mobile) */}
        <div className="flex md:hidden items-center w-1/3 pl-2">
          <button
            onClick={() => setMobileMenuOpen(prev => !prev)}
            aria-expanded={mobileMenuOpen}
            aria-label={mobileMenuOpen ? "Close menu" : "Open menu"}
            className="w-10 h-10 flex flex-col items-center justify-center gap-[4px] group"
          >
            {mobileMenuOpen ? (
              <>
                <span className="w-5 h-[1px] bg-foreground rotate-45 translate-y-[1px]" />
                <span className="w-5 h-[1px] bg-foreground -rotate-45 -translate-y-[1px]" />
              </>
            ) : (
              <>
                <span className="w-5 h-[1px] bg-foreground group-hover:bg-primary transition-colors" />
                <span className="w-5 h-[1px] bg-foreground group-hover:bg-primary transition-colors" />
                <span className="w-5 h-[1px] bg-foreground group-hover:bg-primary transition-colors" />
              </>
            )}
          </button>
        </div>

        {/* CENTER: Logo Glyph */}
        <div className="flex justify-center w-1/3 group">
          <Link
            to="/"
            aria-label="FlowMint home"
            className="relative flex items-center justify-center"
            onClick={(e) => {
              if (pathname !== "/") return
              e.preventDefault()
              window.scrollTo({ top: 0, behavior: scrollBehavior() })
            }}
          >
            {/* Logo */}
            <div className="relative w-28 md:w-36 h-10 md:h-12 flex items-center justify-center">
              <img
                src="/logo.png"
                alt=""
                className="w-full h-full object-contain filter grayscale brightness-50 group-hover:grayscale-0 group-hover:brightness-100 transition-all duration-500 animate-logo-smooth group-hover:animation-none"
              />
            </div>
          </Link>
        </div>


        {/* RIGHT SIDE: Docs (Desktop) */}
        <div className="hidden md:flex items-center justify-end gap-10 w-1/3 pr-4">
          <button
            onClick={() => navigate("/docs")}
            className="text-[11px] font-medium tracking-[0.15em] text-foreground/65 hover:text-foreground transition-all duration-300 uppercase relative overflow-hidden group"
          >
            Docs
            <span className="absolute bottom-0 left-0 w-full h-[1px] bg-primary -translate-x-[105%] group-hover:translate-x-0 transition-transform duration-300 ease-out" />
          </button>
        </div>


        {/* Tiny technical markers embedded into navbar edges (Right) */}
        <div className="absolute right-0 top-0 bottom-0 w-6 flex flex-col justify-between py-2 items-center opacity-30 pointer-events-none" aria-hidden="true">
          <span className="w-1 h-[1px] bg-foreground" />
          <span className="text-[10px] rotate-[90deg] tracking-[0.2em] font-medium text-foreground">NAV</span>
          <span className="w-1 h-[1px] bg-foreground" />
        </div>
      </div>

      {/* Mobile Menu Overlay */}
      <AnimatePresence>
        {mobileMenuOpen && (
          <m.div
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            transition={{ duration: 0.3, ease: [0.16, 1, 0.3, 1] }}
            className="absolute top-16 left-0 w-full bg-[#f5f5f3]/95 backdrop-blur-md border-b border-foreground/10 pointer-events-auto md:hidden"
          >
            <div className="flex flex-col px-6 py-8 gap-6">
              <button
                onClick={() => { navigate("/flowgen"); setMobileMenuOpen(false); }}
                className="flex items-center justify-between py-2 border-b border-foreground/5"
              >
                <span className="text-[14px] font-medium tracking-[0.15em] text-foreground uppercase">FlowGen</span>
                <span className="text-[10px] font-mono text-foreground/65">01</span>
              </button>
              <button
                onClick={() => { navigate("/docs"); setMobileMenuOpen(false); }}
                className="flex items-center justify-between py-2 border-b border-foreground/5"
              >
                <span className="text-[14px] font-medium tracking-[0.15em] text-foreground uppercase">Docs</span>
                <span className="text-[10px] font-mono text-foreground/65">02</span>
              </button>
            </div>

          </m.div>
        )}
      </AnimatePresence>
    </nav>
  )
}
