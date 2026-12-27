<div align="center">

<a href="https://k-flowmint.vercel.app/"><img src="docs/images/banner.webp" alt="FlowMint. Paperwork, done in bulk. Make certificates and QR codes from a list. Merge, split, and compress PDFs." width="100%"></a>

### Documents and QR codes in bulk, entirely in your browser

[![Live demo](https://img.shields.io/badge/Live_demo-39FF14?style=for-the-badge)](https://k-flowmint.vercel.app/)
[![User guide](https://img.shields.io/badge/User_guide-0a0a0a?style=for-the-badge)](docs/USER_GUIDE.md)
[![Report a problem](https://img.shields.io/badge/Report_a_problem-0a0a0a?style=for-the-badge)](https://github.com/LUNAxKRISHNA/Flow-Mint/issues)

[![React 19](https://img.shields.io/badge/React-19-39FF14?logo=react&logoColor=white&labelColor=0a0a0a)](https://react.dev/)
[![Vite 8](https://img.shields.io/badge/Vite-8-39FF14?logo=vite&logoColor=white&labelColor=0a0a0a)](https://vite.dev/)
[![Tailwind CSS 3](https://img.shields.io/badge/Tailwind_CSS-3-39FF14?logo=tailwindcss&logoColor=white&labelColor=0a0a0a)](https://tailwindcss.com/)

[FlowGen](#flowgen) · [FlowCode](#flowcode) · [FlowPDF](#flowpdf) · [FlowImage](#flowimage) · [FlowMail](#flowmail) · [Getting started](#getting-started) · [Documentation](#documentation) · [Contributing](#contributing)

</div>

FlowMint is a set of small tools for repetitive document work. Four are ready today:

| | Tool | What it makes |
| :---: | --- | --- |
| **01** | [**FlowGen**](#flowgen) | Certificates, badges, letters, and invitations, one for every row of a CSV |
| **02** | [**FlowCode**](#flowcode) | QR codes in your own style, one at a time or one for every row of a CSV |
| **03** | [**FlowPDF**](#flowpdf) | Merged, split, compressed, and locked PDFs, print sheets, page images, and Markdown |
| **04** | [**FlowImage**](#flowimage) | Many images resized, compressed, converted, cropped, renamed, or watermarked at once, and icon sets |
| **06** | [**FlowMail**](#flowmail) | A personal email for everyone on a list, with their own file, from your Gmail |

> [!NOTE]
> **Your files stay with you.** There is no account and no backend. Designs and data are processed on your own device and are never uploaded. The one exception is your choice: emails that you send with FlowMail go through your own Gmail account.

## FlowGen

![FlowGen: one design and a CSV in, a finished file for every row out](docs/images/flowgen-title.webp)

Place text fields on your template, connect them to the columns of a CSV, and download one finished file per row.

![Uploading a certificate template, placing fields, mapping a CSV and generating 12 PDFs](docs/images/demo.webp)

| Feature | Details |
| --- | --- |
| **Image and PDF templates** | PNG, JPG, WebP, or the first page of a PDF |
| **Visual editor** | Drag, resize, and rename fields on the template, with centre snapping and undo |
| **Data preview** | See any CSV row on the template before you export |
| **Typography controls** | 12 font families, with size, weight, italic, alignment, and colour |
| **Automatic mapping** | Fields are matched to similarly named CSV columns, and any match can be changed |
| **Saved projects** | Work saves itself in your browser, ready to reopen, rename, or copy |
| **Batch export** | Up to 500 documents per run, rendered at 2×, as a ZIP or a single PDF for printing |
| **Custom filenames** | Name files from any column; duplicates are numbered |
| **Straight to email** | Click **Email** to open the finished files and your list in [FlowMail](#flowmail) |
| **Responsive layout** | The editor adapts to phones and small screens |

### How it works

| 1. Load a template | 2. Place and style fields |
| :---: | :---: |
| ![Upload page for a template](docs/images/upload.webp) | ![Editor with four fields and the field inspector](docs/images/editor.png) |
| **3. Map CSV columns** | **4. Download the batch** |
| ![Window for choosing the column of each field](docs/images/csv-mapping.png) | ![Generation complete dialog showing 12 of 12 files](docs/images/generation-complete.png) |

**The result:** one document per row.

![Six certificates generated from the sample template and CSV](docs/images/output.png)

## FlowCode

![FlowCode: QR codes in your own style, one at a time or hundreds from a CSV](docs/images/flowcode-title.webp)

Choose what the code holds, make it look like yours, and export it for a screen or for print.

![Designing a QR code with its own colours and a caption](docs/images/flowcode.webp)

| Feature | Details |
| --- | --- |
| **Links and text** | Opens a website, or shows a message |
| **Wi-Fi** | Offers to join the network, with no password to type |
| **Business cards** | Saves a contact with job title, company, phone, email, and website, even offline |
| **Your own look** | Colours, square, rounded, or dotted shapes, a logo in the middle, and a caption |
| **Scan check** | A warning, with the reason, when a code may be hard to scan |
| **One or many** | A single code, or up to 500 from a CSV, with captions and filenames from any column |
| **Sharp files** | PNG for screens; SVG and PDF stay sharp at any size |
| **Saved designs** | Designs save themselves in your browser, ready to reopen or copy |

**The result:** one design, and a different code for every row.

![Six QR codes in one style, made from the sample list of ticket links](docs/images/flowcode-output.webp)

## FlowPDF

Everyday jobs for PDFs and photos, on one page and without uploading them.

![A signature and a line of text added to a page in Edit PDF](docs/images/flowpdf-edit.webp)

| Feature | Details |
| --- | --- |
| **Merge PDFs** | PDFs and photos in one file, in any order |
| **Split PDF** | One PDF per page, per range, or for every few pages |
| **PDF to images** | Every page as a PNG or JPG |
| **Compress PDF** | Smaller photos and scans, with text that stays sharp |
| **Multiple pages per sheet** | 2, 4, 6, or 9 pages on A4 or Letter, with margins, gaps, and cut lines |
| **Lock or unlock PDF** | Add a password, or remove one you know |
| **Edit PDF** | Add text, images, and a drawn or photographed signature to any page |
| **PDF to Markdown** | The text with headings, lists, and simple tables, for notes and AI tools |
| **Add watermark** | Text in any script, or an image, on every page |
| **Your order** | Add several files, then move, turn, or remove pages |
| **Limits** | 50 files, 500 pages, and 200 MB at a time |

## FlowImage

Changes up to 200 images at once. Every setting can be combined in one export.

![Cropping four pictures to the same shape, with a frame around what stays](docs/images/flowimage.webp)

| Feature | Details |
| --- | --- |
| **Resize** | Fit a size, fill it exactly, or use a percentage, with common sizes to pick from |
| **Compress** | By quality, or below a file size such as 200 KB |
| **Convert** | JPG, PNG, or WebP |
| **Crop and turn** | One shape for all images, with its own frame for each |
| **Rename** | Original name, numbers, and the date |
| **Add watermark** | Text in any script, or an image |
| **Icon set** | Favicon, iPhone, and Android icons from one logo, ready for a website |
| **Before and after** | The finished image and its size, before you export |
| **Private** | The place a photo was taken and other hidden details are removed |

## FlowMail

Write one message, and send everyone on a list their own email from your Gmail account.

![Writing a message in FlowMail, with the email of one person next to it](public/shots/flowmail.webp)

| Feature | Details |
| --- | --- |
| **Personal messages** | Fill in names and other columns of your CSV, in the subject and the message |
| **Formatting** | Fonts, sizes, colours, bold, italic, underline, alignment, lists, and links |
| **Files** | One for each person, the same for everyone, or none. Drop them in together, or as a ZIP |
| **From FlowGen** | Certificates arrive with your list, already matched to each person |
| **Check first** | Look through every email, and send a test to yourself |
| **No repeats** | Stop and continue at any time. FlowMail remembers who got an email |

It can send for you, but it cannot read your mail. Gmail allows about 500 emails a day, so FlowMail sends up to 400 at a time. It needs a [short setup](CONTRIBUTING.md#email-with-gmail) if you run your own copy.

## Coming soon

Another tool is on the way, and it will work the same way: no upload and no account.

## Getting started

You need [Node.js](https://nodejs.org/) 22.13 or later.

```bash
git clone https://github.com/LUNAxKRISHNA/Flow-Mint.git
cd Flow-Mint
npm install
npm run dev
```

Open the URL that Vite prints, normally <http://localhost:5173>.

### Try the sample files

**FlowGen:** 12 certificates

1. Click **Make bulk documents** and upload [`certificate-template.png`](examples/certificate-template.png).
2. Click the **T** button to add a field, and name it `Name`. Repeat for `Course`, `Date`, and `Certificate ID`, dragging each into place.
3. Click the database button and upload [`certificate-data.csv`](examples/certificate-data.csv). The columns are mapped for you.
4. Click **Done**, choose **PDF** or **PNG**, then click **Generate**.

**FlowCode:** 6 ticket codes

1. Click **Tools**, then **New QR code**, and choose **Many from a CSV**.
2. Add [`ticket-links.csv`](examples/ticket-links.csv), and choose `Link` as the content and `Ticket` as the caption.
3. Pick your colours and shapes, and use the arrows to look through the codes.
4. Choose **PNG**, **SVG**, or **PDF**, then click **Export**.

**FlowPDF:** 8 pages on 2 sheets

1. Click **Tools**, then **FlowPDF**, and choose **Multiple pages per sheet**.
2. Add [`print-handout.pdf`](examples/print-handout.pdf), and choose **4** pages per sheet.
3. Turn on the cut lines if you like, then click **Export**.

## Tech stack

| Area | Tools |
| --- | --- |
| Application | React 19, React Router 7, Vite 8 |
| Interface | Tailwind CSS 3, Radix UI, Framer Motion, Lucide |
| Documents | Canvas API, `pdfjs-dist`, `@cantoo/pdf-lib`, `papaparse`, `uqr`; other PDF files and ZIP files are written by built-in code |
| Hosting | Vercel, with Vercel Web Analytics |

## Documentation

| Document | Contents |
| --- | --- |
| [User guide](docs/USER_GUIDE.md) | Making documents and QR codes, working with PDFs, and troubleshooting |
| [Architecture](docs/ARCHITECTURE.md) | Source layout, data flow, and the generation engine |
| [Product requirements](docs/PRD.md) | Goals, known problems, and what comes next |
| [Design](docs/DESIGN.md) | Visual design reference |

## Contributing

Bug reports and pull requests are welcome. The [contributing guide](CONTRIBUTING.md) covers setup, tests, common changes, and deployment.

---

<div align="center">

Made by [LUNAxKRISHNA](https://github.com/LUNAxKRISHNA)

</div>
