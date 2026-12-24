import { Link } from "react-router-dom"
import { Button } from "@/components/ui/button"
import MessageScreen from "@/shared/page/MessageScreen"
import { usePageTitle } from "@/shared/page/usePageTitle"

export default function NotFound() {
  usePageTitle("Page not found")

  return (
    <>
      {/* The server answers every address, so tell search engines that this is not a page */}
      <meta name="robots" content="noindex" />
      <MessageScreen label="404" title="Page not found" text="There is nothing at this address. The link may be old, or it may have a typing mistake.">
        <Button asChild><Link to="/tools">See all tools</Link></Button>
        <Button asChild variant="outline"><Link to="/">Go to the home page</Link></Button>
      </MessageScreen>
    </>
  )
}
