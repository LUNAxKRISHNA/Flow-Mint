/** Top of a page: label, two-line heading, one sentence, and an optional main button. */
export default function PageHeader({ label, title, accent, action, children }) {
  return (
    <header className="flex flex-col sm:flex-row sm:items-end justify-between gap-6">
      <div>
        <p className="mono-label text-foreground/65 mb-3">§ {label}</p>
        <h1 className="font-bold text-[36px] md:text-[56px] leading-[1.05] tracking-tight uppercase">
          {title}<br />
          <span className="mark">{accent}</span>
        </h1>
        <p className="text-sm text-foreground/70 mt-5 max-w-md leading-relaxed">{children}</p>
      </div>
      {action}
    </header>
  )
}
