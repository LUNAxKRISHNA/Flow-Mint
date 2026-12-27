import { Link } from "react-router-dom"
import { ArrowRight } from "lucide-react"
import Footer from "@/components/layout/Footer"
import ToolGrid from "@/components/tools/ToolGrid"
import { isLive, LIVE_TOOLS, TOOLS } from "@/modules/registry"
import { MAX_ROWS } from "@/shared/export/formats"
import { CAN_EMAIL } from "@/shared/mail/handoff"
import { usePageTitle } from "@/shared/page/usePageTitle"

const FACTS = [
  ["Nothing is uploaded", "Your designs, lists, PDFs, and images stay on this device, unless you choose to email them."],
  ["No account", "Open a tool and start. It is free."],
  [`Up to ${MAX_ROWS} at a time`, "Files from a list, or pages of your PDFs. Images go up to 200."],
  ["Ready to print or share", "Save as PDF, PNG, JPG, or SVG. Several files come in a ZIP."],
]

const PLANNED_TOOLS = TOOLS.filter((tool) => !isLive(tool))

const WIDTH = "max-w-7xl mx-auto px-6 md:px-12"
const HEADING = "text-4xl md:text-6xl font-bold tracking-tight leading-[1.05] uppercase"

export default function Home() {
  usePageTitle(null)

  return (
    <>
      <main>
        <section className="system-grid pt-28 pb-20 md:pt-32 lg:pb-24">
          <div className={`${WIDTH} grid items-center gap-14 lg:grid-cols-2 lg:gap-16`}>
            <div>
              <h1 className="text-[40px] xs:text-[46px] md:text-[80px] lg:text-[60px] xl:text-[84px] font-bold leading-none tracking-tighter uppercase">
                Paperwork.<br />
                <span className="mark mt-1">Done in bulk.</span>
              </h1>
              <p className="mt-7 max-w-md text-lg leading-relaxed text-foreground/75">
                Fill one template for a whole list, make QR codes, edit PDFs, and resize or convert many images at once. It is free, with no account, and your files stay on your device.
              </p>
            </div>
            <ul className="grid grid-cols-2 gap-3 md:gap-4 [&>li:last-child:nth-child(odd)]:col-span-2 [&>li:last-child:nth-child(odd)_a>span:first-child]:px-[34%]">
              {LIVE_TOOLS.map((tool) => <ToolTile key={tool.id} tool={tool} />)}
            </ul>
          </div>
        </section>

        <section aria-label="Good to know" className="border-y border-foreground/15 bg-white">
          <dl className={`${WIDTH} grid sm:grid-cols-2 lg:grid-cols-4 gap-x-8 gap-y-7 py-10`}>
            {FACTS.map(([title, text]) => (
              <div key={title}>
                <dt className="font-bold">{title}</dt>
                <dd className="mt-1 text-sm leading-relaxed text-foreground/70">{text}</dd>
              </div>
            ))}
          </dl>
        </section>

        <section className="bg-foreground py-20 text-background md:py-28">
          <div className={WIDTH}>
            <h2 className={HEADING}>Every tool.<br /><span className="text-primary">Three steps.</span></h2>
            <ul className="mt-12 grid gap-x-10 gap-y-16 lg:grid-cols-2 lg:gap-x-14">
              {LIVE_TOOLS.map((tool) => <ToolSteps key={tool.id} tool={tool} />)}
            </ul>
          </div>
        </section>

        {/* Google asks for this on the home page, before it lets everyone use FlowMail */}
        {CAN_EMAIL && (
          <section aria-labelledby="google" className="border-b border-foreground/15 bg-white py-14">
            <div className={`${WIDTH} grid gap-4 lg:grid-cols-2 lg:gap-14`}>
              <h2 id="google" className="text-2xl font-bold tracking-tight md:text-3xl">Why FlowMail asks for your Google account</h2>
              <div className="space-y-4 leading-relaxed text-foreground/75">
                <p>FlowMail sends emails from your own Gmail, so it asks Google for permission to send email for you. It sends only what you write, to the people on your list, when you click to send. It cannot read your mail.</p>
                <p>The other tools never ask you to sign in. <Link to="/privacy" className="font-medium text-foreground underline decoration-primary decoration-2 underline-offset-4">Privacy policy</Link></p>
              </div>
            </div>
          </section>
        )}

        {PLANNED_TOOLS.length > 0 && (
          <section className="system-grid py-20 md:py-28">
            <div className={WIDTH}>
              <h2 className={HEADING}>More is<br /><span className="mark">on the way.</span></h2>
              <p className="mt-5 mb-10 max-w-md leading-relaxed text-foreground/75">It will work the same way: no upload and no account.</p>
              <ToolGrid tools={PLANNED_TOOLS} />
            </div>
          </section>
        )}
      </main>
      <Footer />
    </>
  )
}

const startOf = ({ id, start }) => start?.path ?? `/${id}`

function ToolTile({ tool }) {
  const { Art, action } = tool
  return (
    <li>
      <Link to={startOf(tool)} className="group flex h-full flex-col overflow-hidden rounded-sm border border-foreground/25 bg-white transition-colors hover:border-foreground">
        <span className="system-grid flex h-36 items-center justify-center overflow-hidden bg-primary/10 px-[16%] sm:h-52 lg:h-48">
          <Art />
        </span>
        <span className="flex flex-1 items-center justify-between gap-2 p-3 text-sm font-bold leading-tight group-hover:bg-primary group-hover:text-primary-foreground sm:p-4 sm:text-base">
          {action} <ArrowRight className="h-4 w-4 shrink-0" aria-hidden="true" />
        </span>
      </Link>
    </li>
  )
}

function ToolSteps({ tool }) {
  const { id, name, action, shot, steps } = tool
  return (
    <li className="flex flex-col">
      <img src={`/shots/${id}.webp`} width="1280" height="736" loading="lazy" alt={shot} className="h-auto w-full rounded-sm border border-white/20" />
      <p className="mono-label mt-6 text-background/75">{name}</p>
      <h3 className="mt-2 text-2xl font-bold tracking-tight md:text-3xl">{action}</h3>
      <ol className="mt-5 space-y-3">
        {steps.map(({ title, text }, index) => (
          <li key={title} className="flex gap-4">
            <span className="font-mono text-primary" aria-hidden="true">{index + 1}</span>
            <p className="leading-relaxed text-background/75"><strong className="text-background">{title}.</strong> {text}</p>
          </li>
        ))}
      </ol>
      <Link to={startOf(tool)} className="group mt-6 inline-flex items-center gap-2 self-start font-bold text-primary underline-offset-4 hover:underline">
        Open {name} <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" aria-hidden="true" />
      </Link>
    </li>
  )
}
