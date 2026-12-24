import { AlertCircle } from "lucide-react"

export default function ErrorNote({ children }) {
  return (
    <div role="alert" className="p-3 bg-red-500/10 border border-red-500/20 flex items-center gap-3 text-red-700 text-sm">
      <AlertCircle className="h-4 w-4 shrink-0" />
      {children}
    </div>
  )
}
