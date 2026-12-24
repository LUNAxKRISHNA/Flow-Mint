import { Link } from "react-router-dom"
import { ArrowRight, Plus } from "lucide-react"
import { isLive } from "@/modules/registry"

/** Cards for the given tools: the ones that are ready are large and come first. */
export default function ToolGrid({ tools }) {
  const live = tools.filter(isLive)
  const planned = tools.filter((tool) => !isLive(tool))
  return (
    <div className="space-y-4">
      {live.length > 0 && (
        <ul className={`grid gap-4 ${live.length > 1 ? "lg:grid-cols-2 lg:[&>li:last-child:nth-child(odd)]:col-span-2" : ""}`}>
          {live.map((tool) => <LiveCard key={tool.id} tool={tool} />)}
        </ul>
      )}
      {planned.length > 0 && (
        <ul className="grid gap-4 sm:grid-cols-[repeat(auto-fit,minmax(220px,1fr))]">
          {planned.map((tool) => <PlannedCard key={tool.id} tool={tool} />)}
        </ul>
      )}
    </div>
  )
}

function CardLabel({ tool }) {
  return (
    <p className="mono-label whitespace-nowrap text-foreground/70">{tool.number} · {tool.category}</p>
  )
}

function LiveCard({ tool }) {
  const { Art, icon: Icon, start } = tool
  return (
    <li className="group relative flex flex-col sm:flex-row overflow-hidden rounded-sm border border-foreground/25 bg-white transition-colors hover:border-foreground">
      <div className="flex flex-1 flex-col p-6 md:p-8">
        <CardLabel tool={tool} />
        <h3 className="mt-6 text-3xl md:text-4xl font-bold tracking-tight">
          {/* The link covers the whole card */}
          <Link to={`/${tool.id}`} className="after:absolute after:inset-0">{tool.name}</Link>
        </h3>
        <p className="mt-3 max-w-md leading-relaxed text-foreground/75">{tool.description}</p>
        <div className="mt-auto flex flex-wrap items-center gap-x-6 gap-y-3 pt-8 text-sm font-bold">
          <span aria-hidden="true" className="inline-flex h-10 items-center gap-2 rounded-sm bg-primary px-4 text-primary-foreground">
            Open <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
          </span>
          {start && (
            <Link to={start.path} className="relative z-10 inline-flex h-10 items-center gap-2 underline-offset-4 hover:underline">
              <Plus className="h-4 w-4" /> {start.label}
            </Link>
          )}
        </div>
      </div>
      <div className="flex min-h-[220px] items-center justify-center overflow-hidden system-grid bg-primary/10 p-10 sm:w-[42%]">
        {Art ? <Art /> : <Icon className="h-20 w-20" strokeWidth={1.25} aria-hidden="true" />}
      </div>
    </li>
  )
}

/** The details are blurred and hidden from screen readers, so only "Coming soon" can be read. */
function PlannedCard({ tool }) {
  const { icon: Icon } = tool
  return (
    <li className="relative overflow-hidden rounded-sm border border-dashed border-foreground/30">
      <div aria-hidden="true" className="flex select-none flex-col p-5 blur-[6px] xl:p-6">
        <CardLabel tool={tool} />
        <Icon className="mt-6 h-7 w-7 text-foreground/60" strokeWidth={1.5} />
        <p className="mt-4 text-xl font-bold tracking-tight text-foreground/75">{tool.name}</p>
        <p className="mt-2 text-sm leading-relaxed text-foreground/70">{tool.description}</p>
      </div>
      <div className="absolute inset-0 flex items-center justify-center">
        <span className="mono-label rounded-sm border border-foreground/25 bg-white px-4 py-2">Coming soon</span>
      </div>
    </li>
  )
}
