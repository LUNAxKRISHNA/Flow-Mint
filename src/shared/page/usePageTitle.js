import { useEffect } from "react"

/** Set the title of the browser tab: "Your projects · FlowMint", or just the name of the site. */
export function usePageTitle(title) {
  useEffect(() => {
    document.title = title ? `${title} · FlowMint` : "FlowMint"
  }, [title])
}
