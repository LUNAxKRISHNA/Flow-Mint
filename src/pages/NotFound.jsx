import { Link } from "react-router-dom"
import { Button } from "@/components/ui/button"
import { usePageTitle } from "@/shared/page/usePageTitle"

export default function NotFound() {
  usePageTitle("Page not found")

  return (
    <main className="min-h-screen system-grid flex items-center justify-center p-6 pt-24 font-['Space_Grotesk']">
      {/* The server answers every address, so tell search engines that this is not a page */}
      <meta name="robots" content="noindex" />
      <div className="max-w-md text-center">
        <p className="mono-label text-foreground/65">404</p>
        <h1 className="mt-3 text-3xl font-bold tracking-tight">Page not found</h1>
        <p className="mt-3 text-sm leading-relaxed text-foreground/70">
          There is nothing at this address. The link may be old, or it may have a typing mistake.
        </p>
        <div className="mt-6 flex flex-wrap justify-center gap-3">
          <Button asChild><Link to="/flowgen">Open FlowGen</Link></Button>
          <Button asChild variant="outline"><Link to="/">Go to the home page</Link></Button>
        </div>
      </div>
    </main>
  )
}
