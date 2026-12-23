<div align="center">

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/images/logo-dark.png">
  <img src="public/logo.png" alt="FlowMint" width="420">
</picture>

**Turn one template and a CSV into a ZIP of personalised PDFs or PNGs, entirely in your browser.**

[![React 19](https://img.shields.io/badge/React-19-61DAFB?logo=react&logoColor=black)](https://react.dev/)
[![Vite 8](https://img.shields.io/badge/Vite-8-646CFF?logo=vite&logoColor=white)](https://vite.dev/)
[![Tailwind CSS 3](https://img.shields.io/badge/Tailwind_CSS-3-06B6D4?logo=tailwindcss&logoColor=white)](https://tailwindcss.com/)

[**Live demo**](https://k-flowmint.vercel.app/) · [User guide](docs/USER_GUIDE.md) · [Architecture](docs/ARCHITECTURE.md) · [Development](docs/DEVELOPMENT.md) · [Design](docs/DESIGN.md) · [Contributing](CONTRIBUTING.md)

</div>

![Uploading a certificate template, placing fields, mapping a CSV and generating 12 PDFs](docs/images/demo.webp)

FlowMint's working module, **FlowGen**, fills in certificates, badges, invitations, or any other design where only a few lines of text change. There is no account and no backend: your template and data are processed on your own device.

## Features

- **Image and PDF templates.** Use a PNG, JPG, WebP, or the first page of a PDF.
- **Visual editor.** Drag, resize, and rename text fields directly on the template.
- **Typography controls.** 12 font families, plus size, weight, italic, alignment, and colour.
- **Automatic column mapping.** Fields are matched to similarly named CSV columns, and you can change any match.
- **Saved projects.** Work saves itself in your browser, ready to reopen, copy, or rename.
- **Batch export.** Up to 100 documents per run, rendered at 2× and downloaded as one ZIP.
- **Named files.** Pick the column used for filenames; duplicates get a number.
- **Mobile layout.** On small screens the toolbar and inspector move to the bottom.

## Quick start

You need [Node.js](https://nodejs.org/) 22.13 or later.

```bash
git clone https://github.com/LUNAxKRISHNA/Flow-Mint.git
cd Flow-Mint
npm install
npm run dev
```

Open the URL that Vite prints, normally <http://localhost:5173>.

### Try it with the sample files

1. Click **FlowGen** and upload [`examples/certificate-template.png`](examples/certificate-template.png).
2. Click the **T** button to add a field, and name it `Name`. Repeat for `Course`, `Date`, and `Certificate ID`, dragging each into place.
3. Click the database button and upload [`examples/certificate-data.csv`](examples/certificate-data.csv). The columns are mapped for you.
4. Click **Commit Pipeline**, choose **PDF** or **PNG**, then click **Generate**.

This is the kind of result you get:

![Six certificates generated from the sample template and CSV](docs/images/output.png)

## Screenshots

| Load a template | Place and style fields |
| :---: | :---: |
| ![Template upload screen scanning a certificate](docs/images/template-scan.png) | ![Editor with four fields and the field inspector](docs/images/editor.png) |
| **Map CSV columns** | **Download the batch** |
| ![CSV mapping dialog with all fields mapped](docs/images/csv-mapping.png) | ![Generation complete dialog showing 12 of 12 files](docs/images/generation-complete.png) |

<details>
<summary>Landing page and mobile editor</summary>

<br>

![Scrolling through the FlowMint landing page](docs/images/landing.webp)

<img src="docs/images/mobile-editor.png" alt="Field inspector on a phone-sized screen" width="280">

</details>

## Current limitations

- Projects are saved only in the browser where you made them. They do not sync between devices, and clearing the site data removes them.
- CSV files are not saved with projects, because they often hold personal details. Add the file again after reopening one.
- Data must be a `.csv` file. Excel files must be saved as CSV first.
- Exported PDFs contain a flat image, so their text cannot be selected or searched.
- Each field is a single line. Text that is too long is cut off at the edge of its box.

The [user guide](docs/USER_GUIDE.md#troubleshooting) covers these and their workarounds.

## Tech stack

| Area | Tools |
| --- | --- |
| App | React 19, React Router 7, Vite 8 |
| Interface | Tailwind CSS 3, Radix UI, Framer Motion, Lucide |
| Documents | Canvas API, `pdfjs-dist` (reads PDF templates), `fflate` (creates the ZIP) |
| Hosting | Vercel, with Vercel Web Analytics |

PDF files are written by a small built-in function, with no PDF-writing library. See [Architecture](docs/ARCHITECTURE.md) for how the pieces fit together.

## Project status

| Module | Purpose | Status |
| --- | --- | --- |
| FlowGen | Bulk document generation | Available |
| AssetFlow | Digital asset management | Planned |
| DataSync | Live data from APIs | Planned |

## Contributing

Bug reports and pull requests are welcome. Start with the [contributing guide](CONTRIBUTING.md).

## Author

Made by [LUNAxKRISHNA](https://github.com/LUNAxKRISHNA).
