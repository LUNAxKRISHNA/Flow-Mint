import { useEffect } from "react"
import { useLocation, useNavigationType } from "react-router-dom"

/** Start at the top after following a link. Going back keeps the browser's own position. */
export function useScrollToTop() {
  const { key } = useLocation()
  const type = useNavigationType()
  useEffect(() => {
    if (type !== "POP") window.scrollTo(0, 0)
  }, [key, type])
}
