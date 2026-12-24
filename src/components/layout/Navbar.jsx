import { Link, NavLink, useLocation } from "react-router-dom"
import { scrollBehavior } from "@/shared/page/scrollBehavior"

const LINKS = [
  { text: "Tools", path: "/tools" },
  { text: "Docs", path: "/docs" },
]

export default function Navbar() {
  const { pathname } = useLocation()

  const handleLogoClick = (e) => {
    if (pathname !== "/") return
    e.preventDefault()
    window.scrollTo({ top: 0, behavior: scrollBehavior() })
  }

  return (
    <nav aria-label="Main" className="fixed inset-x-0 top-0 z-50 h-16 border-b border-foreground/10 bg-background/90 backdrop-blur-sm">
      <div className="flex h-full items-center justify-between px-4 md:px-8">
        <Link to="/" aria-label="FlowMint home" onClick={handleLogoClick} className="flex h-10 items-center">
          <img src="/logo.png" alt="" className="h-7 md:h-8 w-auto" />
        </Link>
        <div className="flex items-center gap-1 md:gap-2">
          {LINKS.map(({ text, path }) => (
            <NavLink
              key={path}
              to={path}
              className="flex h-10 items-center px-3 text-sm font-medium decoration-primary decoration-[3px] underline-offset-8 hover:underline aria-[current=page]:underline"
            >
              {text}
            </NavLink>
          ))}
        </div>
      </div>
    </nav>
  )
}
