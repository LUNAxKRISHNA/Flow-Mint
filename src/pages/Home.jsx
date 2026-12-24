import { Link } from "react-router-dom"
import CertificateDemo from "@/components/home/CertificateDemo"
import Footer from "@/components/layout/Footer"
import ToolGrid from "@/components/tools/ToolGrid"
import { Button } from "@/components/ui/button"
import { LIVE_TOOLS, TOOLS } from "@/modules/registry"
import { MAX_ROWS } from "@/shared/export/formats"
import { usePageTitle } from "@/shared/page/usePageTitle"

const FACTS = [
  ["Nothing is uploaded", "Your designs, lists, PDFs, and images stay on this device."],
  ["No account", "Open a tool and start. It is free."],
  [`Up to ${MAX_ROWS} at a time`, "Files from a list, or pages of your PDFs. Images go up to 200."],
  ["Ready to print or share", "Save as PDF, PNG, JPG, or SVG. Several files come in a ZIP."],
]

const STEPS = [
  ["Load your design", "Use a PNG, JPG, WebP, or PDF that you already have, with space for the text."],
  ["Place the text", "Add a field for each detail, drag it into place, and choose a font and colour."],
  ["Add your list", "Upload a CSV. Check a real row in the design, then export all of them."],
]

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
                Make certificates and QR codes from a list, edit PDFs, and resize or convert many images at once. It is free, with no account, and your files stay on your device.
              </p>
              <div className="mt-8 flex flex-wrap gap-3">
                {LIVE_TOOLS.map(({ id, action, icon: Icon, start }, index) => (
                  <Button key={id} asChild size="lg" variant={index ? "outline" : "default"} className="h-12 px-4 text-base font-bold">
                    <Link to={start?.path ?? `/${id}`}><Icon aria-hidden="true" /> {action}</Link>
                  </Button>
                ))}
              </div>
            </div>
            <div>
              <p className="mono-label mb-4 text-foreground/70">One design, every name</p>
              <CertificateDemo />
            </div>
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
            <h2 className={HEADING}>Certificates<br /><span className="text-primary">in three steps.</span></h2>
            <div className="mt-12 grid items-center gap-12 lg:grid-cols-[1fr_1.8fr] lg:gap-16">
              <ol className="space-y-8">
                {STEPS.map(([title, text], index) => (
                  <li key={title} className="flex gap-5">
                    <span className="font-mono text-primary" aria-hidden="true">{index + 1}</span>
                    <div>
                      <h3 className="text-xl font-bold tracking-tight">{title}</h3>
                      <p className="mt-1.5 leading-relaxed text-background/75">{text}</p>
                    </div>
                  </li>
                ))}
              </ol>
              <img
                src="/editor.webp"
                width="1280"
                height="736"
                loading="lazy"
                alt="The FlowGen editor, with a real row shown on a certificate"
                className="h-auto w-full rounded-sm border border-white/20"
              />
            </div>
          </div>
        </section>

        <section className="system-grid py-20 md:py-28">
          <div className={WIDTH}>
            <h2 className={HEADING}>Every tool.<br /><span className="mark">In one place.</span></h2>
            <p className="mt-5 mb-10 max-w-md leading-relaxed text-foreground/75">
              {new Intl.ListFormat("en-US").format(LIVE_TOOLS.map((tool) => tool.name))} {LIVE_TOOLS.length > 1 ? "are" : "is"} ready today. More is on the way, and works the same way: no upload and no account.
            </p>
            <ToolGrid tools={TOOLS} />
          </div>
        </section>
      </main>
      <Footer />
    </>
  )
}
