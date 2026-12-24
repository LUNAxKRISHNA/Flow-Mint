<div align="center">

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/images/logo-dark.png">
  <img src="public/logo.png" alt="FlowMint" width="400">
</picture>

### Documents and QR codes in bulk, entirely in your browser

Turn one design and a CSV into a finished file for every row.

[![Live demo](https://img.shields.io/badge/Live_demo-39FF14?style=for-the-badge)](https://k-flowmint.vercel.app/)
[![User guide](https://img.shields.io/badge/User_guide-1a1a1a?style=for-the-badge)](docs/USER_GUIDE.md)

[![React 19](https://img.shields.io/badge/React-19-61DAFB?logo=react&logoColor=black)](https://react.dev/)
[![Vite 8](https://img.shields.io/badge/Vite-8-646CFF?logo=vite&logoColor=white)](https://vite.dev/)
[![Tailwind CSS 3](https://img.shields.io/badge/Tailwind_CSS-3-06B6D4?logo=tailwindcss&logoColor=white)](https://tailwindcss.com/)

</div>

![Uploading a certificate template, placing fields, mapping a CSV and generating 12 PDFs](docs/images/demo.webp)

## Overview

FlowMint produces certificates, badges, invitations, and any other design where only a few lines of text change. Place text fields on your template, connect them to the columns of a CSV, and download one finished file per row.

There is no account and no backend. Your template and data are processed on your own device and are never uploaded.

## FlowGen features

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
| **Responsive layout** | The editor adapts to phones and small screens |

## Tools

FlowMint is a set of small tools that share one dashboard. FlowGen, FlowCode, and FlowPDF are ready, and the others are planned.

| Tool | What it is for | Status |
| --- | --- | --- |
| **FlowGen** | Documents from a design and a CSV | Ready |
| **FlowCode** | QR codes, one at a time or in bulk | Ready |
| **FlowPDF** | Merging PDFs and photos, splitting, print sheets, page images, watermarks, and passwords | Ready |
| **FlowSheet** | Cleaning up a list | Planned |
| **FlowImage** | Changing many images at once | Planned |

### FlowCode

- **What a code can hold:** a link, text, Wi-Fi, or a business card that saves a contact
- **Your own look:** colours, shapes, a logo, and a caption, with a warning when a code may be hard to scan
- **One or many:** a single code, or up to 500 from a CSV
- **Files:** PNG, SVG, and PDF; SVG and PDF stay sharp at any size

![Designing a QR code with its own colours and a caption](docs/images/flowcode.webp)

### FlowPDF

- **Merge PDFs:** PDFs and photos in one file, in any order
- **Split PDF:** one PDF per page, per range, or for every few pages
- **Multiple pages per sheet:** 2, 4, 6, or 9 pages on A4 or Letter, with margins, gaps, and cut lines
- **PDF to images:** every page as a PNG or JPG
- **PDF to Markdown:** the text with headings, lists, and simple tables, for notes and AI tools
- **Compress PDF:** smaller photos and scans, with text that stays sharp
- **Add watermark:** text in any script, or an image, on every page
- **Lock or unlock PDF:** add a password, or remove one you know
- **Your order:** add several files, then move, turn, or remove pages
- **Sharp results:** pages are copied, so text can still be selected
- **Limits:** 50 files, 500 pages, and 200 MB at a time

![Four pages of a handout on one sheet, with cut lines](docs/images/flowpdf.webp)

| Home page | Tools dashboard |
| :---: | :---: |
| ![Home page with a certificate to try](docs/images/home.webp) | ![Dashboard with recent projects and all tools](docs/images/tools.webp) |

## How FlowGen works

| 1. Load a template | 2. Place and style fields |
| :---: | :---: |
| ![Upload page for a template](docs/images/upload.webp) | ![Editor with four fields and the field inspector](docs/images/editor.png) |
| **3. Map CSV columns** | **4. Download the batch** |
| ![Window for choosing the column of each field](docs/images/csv-mapping.png) | ![Generation complete dialog showing 12 of 12 files](docs/images/generation-complete.png) |

**The result:** one document per row.

![Six certificates generated from the sample template and CSV](docs/images/output.png)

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

1. Click **Start with a design** and upload [`certificate-template.png`](examples/certificate-template.png).
2. Click the **T** button to add a field, and name it `Name`. Repeat for `Course`, `Date`, and `Certificate ID`, dragging each into place.
3. Click the database button and upload [`certificate-data.csv`](examples/certificate-data.csv). The columns are mapped for you.
4. Click **Done**, choose **PDF** or **PNG**, then click **Generate**.

For FlowCode, choose **Many from a CSV** and use [`ticket-links.csv`](examples/ticket-links.csv). For FlowPDF, use [`print-handout.pdf`](examples/print-handout.pdf).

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
