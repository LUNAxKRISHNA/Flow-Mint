import * as m from "framer-motion/m"
import { useNavigate } from "react-router-dom"
import { ArrowLeft, Database, Zap, Layout, ArrowRight, Files, Palette, PenLine, Printer, QrCode, Scissors, LockKeyhole, Scaling, Minimize2, Stamp, AppWindow, Mail, Paperclip, Send } from "lucide-react"
import { CAN_EMAIL } from "@/shared/mail/handoff"
import { usePageTitle } from "@/shared/page/usePageTitle"
import Footer from "@/components/layout/Footer"

const Section = ({ title, icon: Icon, children, delay = 0 }) => (
  <m.div
    initial={{ opacity: 0, y: 20 }}
    whileInView={{ opacity: 1, y: 0 }}
    viewport={{ once: true }}
    transition={{ duration: 0.6, delay }}
    className="relative p-8 border border-foreground/10 bg-white/40 backdrop-blur-sm group hover:border-primary/30 transition-colors duration-500"
  >
    <div className="absolute top-0 right-0 p-4 opacity-10 group-hover:opacity-20 transition-opacity">
      <Icon size={48} />
    </div>
    <div className="flex items-center gap-3 mb-6">
      <div className="w-8 h-8 flex items-center justify-center border border-primary/40 bg-primary/5">
        <Icon size={16} className="text-primary-ink" />
      </div>
      <h2 className="text-sm font-medium tracking-[0.2em] uppercase text-foreground">{title}</h2>
    </div>
    <div className="space-y-4 text-[14px] leading-relaxed text-foreground/70">
      {children}
    </div>
  </m.div>
)

export default function Docs() {
  usePageTitle("How FlowMint works")
  const navigate = useNavigate()

  return (
    <div className="min-h-screen bg-[#f5f5f3] text-foreground selection:bg-primary/30">

      {/* Background System Grid */}
      <div className="fixed inset-0 system-grid opacity-[0.03] pointer-events-none" />

      <main className="relative pt-32 pb-24 px-6 md:px-12 max-w-7xl mx-auto">

        {/* Breadcrumb / Back */}
        <m.button
          initial={{ opacity: 0, x: -10 }}
          animate={{ opacity: 1, x: 0 }}
          onClick={() => navigate("/")}
          className="flex items-center gap-2 text-[10px] font-mono tracking-widest uppercase opacity-70 hover:opacity-100 transition-opacity mb-12"
        >
          <ArrowLeft size={12} />
          Back to the home page
        </m.button>

        {/* Hero Section */}
        <header className="mb-24">
          <m.div
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8 }}
          >
            <span className="inline-block text-[10px] font-mono tracking-[0.3em] uppercase text-foreground/70 mb-4">
              Documentation
            </span>
            <h1 className="font-bold tracking-tight leading-none text-6xl md:text-8xl mb-8">
              How it <br />
              <span className="mark">works.</span>
            </h1>
            <p className="max-w-2xl text-lg text-foreground/65 leading-relaxed">
              FlowGen makes a certificate, badge, or letter for every row of a CSV. FlowCode designs QR codes,
              one at a time or for a whole list. FlowPDF merges PDFs and photos, splits PDFs, makes print sheets and page images, and adds text, signatures, watermarks, and passwords.
              FlowImage changes many images at once, and turns a logo into an icon set.
            </p>
          </m.div>
        </header>

        {/* Feature Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 mb-32">
          <Section title="Matching columns" icon={Database} delay={0.1}>
            <p>Columns in your CSV are matched to fields by name, ignoring case, spaces, and punctuation. You see an example value for each one, and can change any of them.</p>
          </Section>
          <Section title="Placing text" icon={Layout} delay={0.2}>
            <p>Use an image, or the first page of a PDF. Drag fields into place and set their font, size, colour, and alignment. Preview any row before you export.</p>
          </Section>
          <Section title="Exporting" icon={Zap} delay={0.3}>
            <p>Everything happens in your browser, so your files are not uploaded. Export up to 500 rows at a time, as PDF or PNG files in a ZIP, or as a single PDF.</p>
            {CAN_EMAIL && <p className="mt-4">To email them instead, click <strong>Email</strong>. FlowMail opens with your list and files ready.</p>}
          </Section>
        </div>

        {/* Implementation Guide */}
        <section className="mb-32">
          <div className="flex items-center gap-4 mb-12">
            <h2 className="text-2xl font-bold tracking-tight">How to use FlowGen</h2>
            <div className="h-px flex-1 bg-foreground/10" />
          </div>

          <div className="space-y-12">
            {[
              {
                step: "01",
                title: "Add your template",
                desc: "Upload a PNG, JPG, WebP, or PDF file. Then add a text field wherever the text changes, and give it the name of a column in your CSV.",
                action: "Start a project",
                path: "/flowgen/new"
              },
              {
                step: "02",
                title: "Add your data",
                desc: "Choose a CSV file with column names in the first row. Check which column fills each field, and which one names the files.",
                action: null
              },
              {
                step: "03",
                title: "Export",
                desc: "Look through a few rows with Preview data, choose PDF, PNG, or a single PDF, and click Generate. The file downloads when it is ready.",
                action: null
              }
            ].map((item, index) => (
              <m.div
                key={index}
                initial={{ opacity: 0, x: -20 }}
                whileInView={{ opacity: 1, x: 0 }}
                viewport={{ once: true }}
                transition={{ duration: 0.6, delay: index * 0.1 }}
                className="flex gap-8 group"
              >
                <span className="text-4xl font-bold text-foreground/65 tabular-nums" aria-hidden="true">{item.step}</span>
                <div className="flex-1 pb-12 border-b border-foreground/5">
                  <h3 className="text-lg font-medium mb-3">{item.title}</h3>
                  <p className="text-foreground/65 max-w-xl mb-6">{item.desc}</p>
                  {item.action && (
                    <button
                      onClick={() => navigate(item.path)}
                      className="flex items-center gap-2 text-[10px] font-bold tracking-widest uppercase text-foreground underline decoration-primary decoration-2 underline-offset-4 hover:gap-4 transition-all"
                    >
                      {item.action} <ArrowRight size={14} />
                    </button>
                  )}
                </div>
              </m.div>
            ))}
          </div>
        </section>

        <section>
          <div className="flex items-center gap-4 mb-12">
            <h2 className="text-2xl font-bold tracking-tight">How to use FlowCode</h2>
            <div className="h-px flex-1 bg-foreground/10" />
          </div>
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <Section title="Content" icon={QrCode}>
              <p>Choose a link, text, Wi-Fi, or a business card that saves you as a contact. For many codes, add a CSV and pick the column with the content. A printed code cannot be changed later.</p>
            </Section>
            <Section title="Style" icon={Palette} delay={0.1}>
              <p>Set the colours and shapes, and add a logo or a caption. A message below the preview tells you when a code may be hard to scan.</p>
            </Section>
            <Section title="Files" icon={Zap} delay={0.2}>
              <p>Use PNG for screens. SVG and PDF stay sharp at any size, so they are best for printing. Test a code with your phone before you print it.</p>
            </Section>
          </div>
          <button
            onClick={() => navigate("/flowcode/new")}
            className="mt-10 flex items-center gap-2 text-[10px] font-bold tracking-widest uppercase text-foreground underline decoration-primary decoration-2 underline-offset-4 hover:gap-4 transition-all"
          >
            Make a QR code <ArrowRight size={14} />
          </button>
        </section>

        <section className="mt-32">
          <div className="flex items-center gap-4 mb-12">
            <h2 className="text-2xl font-bold tracking-tight">How to use FlowPDF</h2>
            <div className="h-px flex-1 bg-foreground/10" />
          </div>
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <Section title="Pages" icon={Files}>
              <p>Add up to 50 PDFs and photos, with 500 pages in total. If a PDF is locked, type its password once. Drag pages into order, or select one to move, turn, or remove it. Your files are not saved, so export before you close the tab.</p>
            </Section>
            <Section title="Merge, split, convert, or compress" icon={Scissors} delay={0.1}>
              <p>Merge makes one PDF from all pages in your list. Split makes several: one for each page, for ranges such as 1-3, 4-6, or for every few pages. Images saves every page as a PNG or JPG. Markdown saves the text for notes and AI tools, but cannot read scans. Compress makes photos and scans smaller, while text stays sharp.</p>
            </Section>
            <Section title="Multiple pages per sheet" icon={Printer} delay={0.2}>
              <p>Put 2, 4, 6, or 9 pages on an A4 or Letter sheet. Set the margin and the gap between pages, and add cut lines if you want to cut them apart. When you print, choose Actual size or 100%, or the printer may shrink the sheet.</p>
            </Section>
            <Section title="Text, images, and signatures" icon={PenLine} delay={0.3}>
              <p>Choose Edit PDF, go to a page, and add text, an image, or your signature. Drag it into place, or drag a corner to resize it. You can draw a signature or use a photo of one. Text that is already in the PDF cannot be changed.</p>
            </Section>
            <Section title="Watermark" icon={Stamp} delay={0.4}>
              <p>Put text or an image on every page, and set its position, size, angle, and strength. It works with every choice except Markdown. A PNG image with a transparent background works best.</p>
            </Section>
            <Section title="Password" icon={LockKeyhole} delay={0.5}>
              <p>Lock the exported PDF with a password. To unlock a PDF, add it, type its password, and export it. FlowMint does not save passwords, so nobody can open the file if you forget yours.</p>
            </Section>
          </div>
          <button
            onClick={() => navigate("/flowpdf")}
            className="mt-10 flex items-center gap-2 text-[10px] font-bold tracking-widest uppercase text-foreground underline decoration-primary decoration-2 underline-offset-4 hover:gap-4 transition-all"
          >
            Open FlowPDF <ArrowRight size={14} />
          </button>
        </section>

        <section className="mt-32">
          <div className="flex items-center gap-4 mb-12">
            <h2 className="text-2xl font-bold tracking-tight">How to use FlowImage</h2>
            <div className="h-px flex-1 bg-foreground/10" />
          </div>
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <Section title="Resize and crop" icon={Scaling}>
              <p>Add up to 200 images. Fit keeps the whole image inside a size, and Fill gives every image exactly that size. Or crop to a shape, such as 1:1. Click Before and drag the frame to choose what stays. To turn an image, select it in the list.</p>
            </Section>
            <Section title="Convert and compress" icon={Minimize2} delay={0.1}>
              <p>Save as JPG, PNG, or WebP. Choose a quality, or type a largest file size, such as 200 KB for an online form. After shows the finished image and its size.</p>
            </Section>
            <Section title="Rename and watermark" icon={Stamp} delay={0.2}>
              <p>Build names from the original name, a number, and today&apos;s date. Put text or a logo on every image. Hidden details, such as the place a photo was taken, are always removed. Your images are not saved, so export before you close the tab.</p>
            </Section>
            <Section title="Icon set" icon={AppWindow} delay={0.3}>
              <p>Turn a logo into the icons for browser tabs, iPhones, and Android. Best is an SVG, or a square image of 512 px or more. The ZIP also has the lines to add to your website.</p>
            </Section>
          </div>
          <button
            onClick={() => navigate("/flowimage")}
            className="mt-10 flex items-center gap-2 text-[10px] font-bold tracking-widest uppercase text-foreground underline decoration-primary decoration-2 underline-offset-4 hover:gap-4 transition-all"
          >
            Open FlowImage <ArrowRight size={14} />
          </button>
        </section>

        {CAN_EMAIL && (
          <section className="mt-32">
            <div className="flex items-center gap-4 mb-12">
              <h2 className="text-2xl font-bold tracking-tight">How to use FlowMail</h2>
              <div className="h-px flex-1 bg-foreground/10" />
            </div>
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              <Section title="Message" icon={Mail}>
                <p>Add a CSV with email addresses and write one message. Click a column to fill in its value for each person, and use the buttons to change fonts, colours, and more. From FlowGen, click Email, and your list comes along.</p>
              </Section>
              <Section title="Files" icon={Paperclip} delay={0.1}>
                <p>Attach a file for each person, the same files for everyone, or none. Files are matched to your list by name, and a row without its file is not sent.</p>
              </Section>
              <Section title="Sending" icon={Send} delay={0.2}>
                <p>Send a test to yourself first. Emails go out from your own Gmail, through Google, up to 400 at a time. You can stop and continue later, and nobody gets the same email twice.</p>
              </Section>
            </div>
            <button
              onClick={() => navigate("/flowmail/new")}
              className="mt-10 flex items-center gap-2 text-[10px] font-bold tracking-widest uppercase text-foreground underline decoration-primary decoration-2 underline-offset-4 hover:gap-4 transition-all"
            >
              Email a list <ArrowRight size={14} />
            </button>
          </section>
        )}

      </main>
      <Footer />
    </div>
  )
}
