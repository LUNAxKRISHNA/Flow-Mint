import FileDrop from "@/shared/files/FileDrop"
import PageHeader from "@/shared/page/PageHeader"
import { ACCEPT } from "../lib/addImages"
import { LOGO_ACCEPT } from "../lib/drawIcons"
import { TASKS } from "../lib/tasks"

export default function StartScreen({ task, busy, notices, onTask, onFiles }) {
  const isIcons = task === "icons"
  return (
    <main className="min-h-screen system-grid pt-28 pb-16">
      <div className="mx-auto max-w-5xl px-6 md:px-12">
        <PageHeader label="04 — FlowImage" title="Change all" accent="your images.">
          Choose where to start, then add your images. You can combine everything except the icon set.
        </PageHeader>
        <div role="group" aria-label="What to do" className="mt-8 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {Object.entries(TASKS).map(([key, { title, detail, icon: Icon }]) => (
            <button
              key={key}
              type="button"
              aria-pressed={task === key}
              onClick={() => onTask(key)}
              className={`flex items-start gap-3 rounded-sm border border-foreground/25 bg-white p-4 text-left transition-colors hover:border-foreground aria-pressed:border-foreground aria-pressed:bg-primary/20 ${key === "icons" ? "lg:col-span-2" : ""}`}
            >
              <Icon className="mt-0.5 h-5 w-5 shrink-0" strokeWidth={1.75} aria-hidden="true" />
              <span>
                <span className="block font-bold tracking-tight">{title}</span>
                <span className="mt-0.5 block text-sm leading-snug text-foreground/70">{detail}</span>
              </span>
            </button>
          ))}
        </div>
        <FileDrop
          key={isIcons ? "logo" : "images"}
          className="relative corner-marks mt-3 min-h-[220px]"
          accept={isIcons ? LOGO_ACCEPT : ACCEPT}
          title={isIcons ? "Drop your logo here, or click to browse" : "Drop images here, or click to browse"}
          hint={isIcons ? "PNG, JPG, WebP, or SVG. Best is a square of 512 px or more. It stays on this device." : "Up to 200 images, with 25 MB each. They stay on this device."}
          busy={busy}
          onFiles={onFiles}
        />
        {notices && <div className="mx-auto mt-4 max-w-xl">{notices}</div>}
      </div>
    </main>
  )
}
