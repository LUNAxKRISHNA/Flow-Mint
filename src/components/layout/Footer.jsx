import { Link } from "react-router-dom"
import { ArrowUp, Star } from "lucide-react"
import { TOOLS, isLive } from "@/modules/registry"
import { scrollBehavior } from "@/shared/page/scrollBehavior"
import Wordmark from "./Wordmark"

const REPO_URL = "https://github.com/LUNAxKRISHNA/Flow-Mint"

const NAV_COLUMNS = [
  {
    label: "Tools",
    links: [
      { text: "All tools", path: "/tools" },
      ...TOOLS.map((tool) => ({ text: tool.name, path: isLive(tool) ? `/${tool.id}` : null })),
    ],
  },
  {
    label: "Help",
    links: [
      { text: "How it works", path: "/docs" },
      { text: "Report a problem", href: `${REPO_URL}/issues` },
    ],
  },
  {
    label: "Project",
    links: [
      { text: "Source code", href: REPO_URL },
      { text: "Contribute", href: `${REPO_URL}/blob/main/CONTRIBUTING.md` },
    ],
  },
]

const LINK_STYLE = "inline-block py-1 font-mono text-[13px] text-white/60 decoration-primary decoration-2 underline-offset-4 hover:text-white hover:underline transition-colors"

function FooterLink({ text, path, href }) {
  if (path) return <Link to={path} className={LINK_STYLE}>{text}</Link>
  if (href) return <a href={href} target="_blank" rel="noopener noreferrer" className={LINK_STYLE}>{text}</a>
  return (
    <span className="inline-block py-1 font-mono text-[13px] text-white/60">
      <span aria-hidden="true" className="inline-block select-none blur-[4px]">{text}</span> Coming soon
    </span>
  )
}

// Lucide no longer ships brand icons
function GitHubMark({ className }) {
  return (
    <svg viewBox="0 0 16 16" fill="currentColor" aria-hidden="true" className={className}>
      <path d="M8 0C3.58 0 0 3.58 0 8c0 3.54 2.29 6.53 5.47 7.59.4.07.55-.17.55-.38 0-.19-.01-.82-.01-1.49-2.01.37-2.53-.49-2.69-.94-.09-.23-.48-.94-.82-1.13-.28-.15-.68-.52-.01-.53.63-.01 1.08.58 1.23.82.72 1.21 1.87.87 2.33.66.07-.52.28-.87.51-1.07-1.78-.2-3.64-.89-3.64-3.95 0-.87.31-1.59.82-2.15-.08-.2-.36-1.02.08-2.12 0 0 .67-.21 2.2.82.64-.18 1.32-.27 2-.27s1.36.09 2 .27c1.53-1.04 2.2-.82 2.2-.82.44 1.1.16 1.92.08 2.12.51.56.82 1.27.82 2.15 0 3.07-1.87 3.75-3.65 3.95.29.25.54.73.54 1.48 0 1.07-.01 1.93-.01 2.2 0 .21.15.46.55.38A8.01 8.01 0 0 0 16 8c0-4.42-3.58-8-8-8Z" />
    </svg>
  )
}

export default function Footer() {
  return (
    <footer className="relative w-full bg-[#0a0a0a] text-white overflow-hidden">
      <div className="absolute inset-x-0 top-0 h-px bg-white/10" />
      <div className="absolute inset-0 system-grid-dark opacity-50 pointer-events-none" />

      <div className="relative max-w-[1400px] mx-auto px-6 md:px-12 pt-16 md:pt-20 pb-8">

        {/* Links */}
        <div className="relative">
          <nav aria-label="Footer" className="grid grid-cols-2 md:grid-cols-3 gap-x-4 md:gap-x-8 gap-y-10">
            {NAV_COLUMNS.map((col) => (
              <div key={col.label}>
                <h2 className="font-mono text-[13px] font-bold mb-3">{col.label}</h2>
                <ul>
                  {col.links.map((link) => (
                    <li key={link.text}>
                      <FooterLink {...link} />
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </nav>

          <button
            type="button"
            aria-label="Back to top"
            onClick={() => window.scrollTo({ top: 0, behavior: scrollBehavior() })}
            className="absolute right-0 top-0 w-10 h-10 flex items-center justify-center rounded-sm border border-white/20 text-white/60 hover:border-primary hover:bg-primary hover:text-primary-foreground transition-colors"
          >
            <ArrowUp size={16} />
          </button>
        </div>

        {/* Star on GitHub */}
        <div className="mt-14 md:mt-16 py-6 border-y border-white/10 flex flex-col sm:flex-row sm:items-center justify-between gap-5">
          <div className="flex items-center gap-4">
            <GitHubMark className="shrink-0 w-7 h-7" />
            <div>
              <h2 className="text-lg font-bold tracking-tight">Find FlowMint useful?</h2>
              <p className="text-sm text-white/60">Star it on GitHub to help others find it.</p>
            </div>
          </div>
          <a
            href={REPO_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="group self-start sm:self-auto shrink-0 h-11 px-5 inline-flex items-center gap-3 rounded-sm border border-primary/40 font-mono text-[13px] font-bold hover:bg-primary hover:text-primary-foreground transition-colors"
          >
            <Star size={16} className="text-primary group-hover:text-primary-foreground group-hover:fill-current transition-colors" />
            Star on GitHub
          </a>
        </div>

        {/* Outlined logo */}
        <Link to="/" aria-label="FlowMint home" className="block mt-14 md:mt-16">
          <Wordmark className="block w-full h-auto" />
        </Link>

        {/* Status and copyright */}
        <div className="mt-10 md:mt-14 flex flex-col sm:flex-row sm:items-center justify-between gap-3 font-mono text-[12px] text-white/60">
          <span className="flex items-center gap-3">
            <span className="status-pulse" />
            Runs in your browser
          </span>
          <span>© {new Date().getFullYear()} FlowMint. Small tools for repetitive document work.</span>
        </div>
      </div>
    </footer>
  )
}
