/** A whole page with one message, such as "Page not found". The buttons are the children. */
export default function MessageScreen({ label, title, text, children }) {
  return (
    <main className="min-h-screen system-grid flex items-center justify-center p-6 pt-24">
      <div className="max-w-md text-center">
        {label && <p className="mono-label text-foreground/65 mb-3">{label}</p>}
        <h1 className="text-3xl font-bold tracking-tight">{title}</h1>
        <p className="mt-3 text-sm leading-relaxed text-foreground/70">{text}</p>
        <div className="mt-6 flex flex-wrap justify-center gap-3">{children}</div>
      </div>
    </main>
  )
}
