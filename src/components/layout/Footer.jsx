import { Link } from "react-router-dom"
import { Star } from "lucide-react"
import { REPO_URL } from "./links"
import Wordmark from "./Wordmark"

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

      <div className="relative max-w-[1400px] mx-auto px-6 md:px-12 py-14 md:py-16">
        {/* Star on GitHub */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-5">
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
        <Link to="/" aria-label="FlowMint home" className="block mt-12 md:mt-14">
          <Wordmark className="block w-full h-auto" />
        </Link>

        <Link to="/privacy" className="mt-8 inline-block text-sm text-white/70 underline underline-offset-4 hover:text-white">Privacy policy</Link>
      </div>
    </footer>
  )
}
