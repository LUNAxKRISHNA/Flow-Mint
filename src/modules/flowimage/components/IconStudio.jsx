import { useEffect, useId, useState } from "react"
import { X } from "lucide-react"
import { Label } from "@/components/ui/label"
import { Checkbox, ColorField, FIELD_CLASS, Group, Slider } from "@/shared/editor/controls"
import GenerationProgress from "@/shared/export/GenerationProgress"
import { useExport } from "@/shared/export/useExport"
import FileDrop from "@/shared/files/FileDrop"
import WarningNote from "@/shared/page/WarningNote"
import { drawIcons, exportIcons, LOGO_ACCEPT } from "../lib/drawIcons"
import { checkLogo } from "../lib/icons"
import StudioLayout from "./StudioLayout"

const FILE_COUNT = 7
const FILES = [
  ["favicon.ico", "Browser tabs, at 16, 32, and 48 px"],
  ["apple-touch-icon.png", "iPhone home screen"],
  ["icon-192.png, icon-512.png", "Android and installed web apps"],
  ["icon-maskable-512.png", "Android icons in any shape"],
  ["site.webmanifest", "App name and list of icons"],
  ["icons.html", "The lines to add to your website"],
]

/** The icons as pictures to show. They are the ones that the export saves. */
function useIconUrls(logo, settings) {
  const [urls, setUrls] = useState(null)
  const { padding, background, isTransparent, isRounded } = settings
  useEffect(() => {
    let active = true
    let made = []
    drawIcons(logo, { padding, background, isTransparent, isRounded }).then((blobs) => {
      if (!active) return
      const entries = Object.entries(blobs).map(([key, blob]) => [key, URL.createObjectURL(blob)])
      made = entries.map(([, url]) => url)
      setUrls(Object.fromEntries(entries))
    }).catch((err) => console.error("Could not draw the icons:", err))
    return () => {
      active = false
      setTimeout(() => made.forEach((url) => URL.revokeObjectURL(url)), 1000) // still on screen for a moment
    }
  }, [logo, padding, background, isTransparent, isRounded])
  return urls
}

/** Turns one logo into the icons of a website or app. */
export default function IconStudio({ logo, settings, busy, notices, switcher, onSettings, onLogo, onExported }) {
  const nameId = useId()
  const urls = useIconUrls(logo, settings)
  const { progress, run, cancel, close } = useExport()
  const { appName, padding, background, isTransparent, isRounded } = settings
  const warnings = checkLogo(logo)

  const handleExport = () => run(FILE_COUNT, async (control) => {
    await exportIcons({ logo, settings, ...control })
    onExported()
    return "Follow icons.html in the ZIP to add the icons to your website."
  })

  return (
    <>
      <StudioLayout
        title="Icon set"
        listName="Logo"
        exportLabel="icon set"
        canExport={!busy}
        onExport={handleExport}
        list={(
          <>
            <Group title="Logo">
              <div className="flex items-center gap-3 border border-foreground/15 bg-card p-3">
                <span className="flex h-14 w-14 shrink-0 items-center justify-center bg-muted p-1"><img src={logo.url} alt="" className="max-h-full max-w-full" /></span>
                <span className="min-w-0 text-xs">
                  <span className="block truncate font-medium" title={logo.name}>{logo.name}</span>
                  <span className="text-foreground/70">{logo.isVector ? "SVG, sharp at any size" : `${logo.w} × ${logo.h} px`}</span>
                </span>
              </div>
              {warnings.map((text) => <WarningNote key={text}><span className="text-xs">{text}</span></WarningNote>)}
              <FileDrop className="p-4 sm:p-4" accept={LOGO_ACCEPT} title="Use another logo" hint="PNG, JPG, WebP, or SVG" busy={busy} onFile={(file) => onLogo([file])} />
              {notices}
            </Group>
            <Group title="What you get">
              <dl className="space-y-3 text-xs">
                {FILES.map(([name, use]) => (
                  <div key={name}><dt className="break-words font-medium">{name}</dt><dd className="mt-0.5 text-foreground/70">{use}</dd></div>
                ))}
              </dl>
            </Group>
          </>
        )}
        preview={urls && <IconPreview urls={urls} name={appName.trim() || "My website"} />}
        settings={(
          <>
            {switcher}
            <Group title="Icons">
              <div className="space-y-1.5">
                <Label htmlFor={nameId} className="text-xs">Name of the website or app</Label>
                <input id={nameId} value={appName} maxLength={45} autoComplete="off" placeholder="My website" onChange={(e) => onSettings({ appName: e.target.value })} className={FIELD_CLASS} />
              </div>
              <Slider label="Space around the logo" unit="%" min={0} max={30} value={padding} onChange={(value) => onSettings({ padding: value })} />
              <ColorField label="Background" value={background} onChange={(value) => onSettings({ background: value })} />
              <Checkbox label="Transparent where possible" checked={isTransparent} onChange={(value) => onSettings({ isTransparent: value })} />
              {!isTransparent && <Checkbox label="Rounded corners" checked={isRounded} onChange={(value) => onSettings({ isRounded: value })} />}
              <p className="text-xs leading-relaxed text-foreground/70">
                Home screen icons always have the background colour and square corners, because phones cut the shape themselves.
              </p>
            </Group>
          </>
        )}
      />
      <GenerationProgress {...progress} format={{ short: "Icons" }} isPdf={false} onCancel={cancel} onClose={close} />
    </>
  )
}

function IconPreview({ urls, name }) {
  return (
    <div className="flex h-full flex-col items-center gap-6 overflow-y-auto p-4 md:gap-10 md:p-10">
      <div className="mt-auto w-full max-w-md space-y-3">
        <Tab urls={urls} name={name} className="bg-white text-neutral-800" />
        <Tab urls={urls} name={name} className="bg-neutral-800 text-neutral-100" />
      </div>
      <div className="flex w-full max-w-md justify-center gap-8 rounded-2xl bg-gradient-to-br from-slate-500 to-slate-800 px-6 py-6 text-white md:py-8">
        <PhoneIcon url={urls.apple} name={name} label="iPhone" className="rounded-[22%]" />
        <PhoneIcon url={urls.maskable} name={name} label="Android" className="rounded-full" />
      </div>
      <div className="mb-auto flex items-end gap-5">
        {[["tab16", 16], ["tab32", 32], ["tab48", 48], ["small", 96]].map(([key, size]) => (
          <figure key={key} className="flex flex-col items-center gap-2">
            <img src={urls[key]} alt="" width={size} height={size} />
            <figcaption className="text-[11px] tabular-nums text-foreground/70">{key === "small" ? "192 px, at half size" : `${size} px`}</figcaption>
          </figure>
        ))}
      </div>
    </div>
  )
}

const Tab = ({ urls, name, className }) => (
  <div className={`flex h-10 items-center gap-2.5 rounded-t-lg px-3 shadow ${className}`}>
    <img src={urls.tab16} srcSet={`${urls.tab16} 1x, ${urls.tab32} 2x`} alt="Icon in a browser tab" width={16} height={16} />
    <span className="min-w-0 flex-1 truncate text-xs">{name}</span>
    <X className="h-3.5 w-3.5 shrink-0 opacity-60" aria-hidden="true" />
  </div>
)

const PhoneIcon = ({ url, name, label, className }) => (
  <figure className="flex w-24 flex-col items-center gap-1.5 text-center">
    <img src={url} alt={`Icon on ${label === "iPhone" ? "an iPhone" : "an Android phone"}`} width={60} height={60} className={className} />
    <span className="w-full truncate text-[11px]">{name}</span>
    <figcaption className="text-[11px] text-white/80">{label}</figcaption>
  </figure>
)
