import { useEffect, useRef, useState } from "react"
import { toEmailHtml } from "../lib/html"

/** The message as it will arrive, away from the styles of this page. Scripts cannot run in it, and links do not open. */
export default function MessagePreview({ html }) {
  const [height, setHeight] = useState(120)
  const observer = useRef(null)
  useEffect(() => () => observer.current?.disconnect(), [])

  // Each message is a new document. Its height also changes with the width of the page.
  const followHeight = (e) => {
    const { body } = e.currentTarget.contentDocument
    observer.current?.disconnect()
    observer.current = new ResizeObserver(() => { if (body.offsetHeight > 0) setHeight(body.offsetHeight) })
    observer.current.observe(body)
  }

  return (
    <iframe
      title="Message"
      sandbox="allow-same-origin" // only to measure it
      srcDoc={`<!doctype html><base target="_blank"><body style="margin:0;overflow-wrap:anywhere">${toEmailHtml(html)}</body>`}
      onLoad={followHeight}
      style={{ height: Math.min(height + 2, 360) }}
      className="block w-full"
    />
  )
}
