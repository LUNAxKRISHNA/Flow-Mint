# Architecture

FlowMint is a single-page React app with no backend. Projects are stored in the browser with IndexedDB. CSV data and generated files stay in memory.

## Overview

This shows FlowGen. [FlowCode](#flowcode) uses the same shared parts.

```mermaid
flowchart LR
    T[Template<br>image or PDF] --> O[Onboarding.jsx]
    O -- "new project" --> S[(IndexedDB<br>projects.js)]
    S <-- "load and autosave" --> E[Editor.jsx<br>owns all state]
    S --> L[Projects.jsx]
    D[CSV file] --> M[CsvUploadModal.jsx]
    M -- "headers, rows" --> E
    E <--> C[Canvas.jsx]
    E <--> P[PropertiesPanel.jsx]
    E -- "rows, placeholders,<br>mappings" --> B[BulkEngine.js]
    B -- "draws each page" --> X[exportPages.js]
    X --> Z[ZIP or PDF download]
```

## Source layout

```text
src/
├── main.jsx                  Entry point
├── App.jsx                   Navbar, analytics, and routes from the registry
├── index.css                 Google Fonts, theme variables, shared effects
├── modules/
│   ├── registry.js           List of tools, live and planned
│   ├── search.js             Finds tools by everyday words
│   ├── flowpdf/, flowsheet/, flowimage/
│   │                         Planned; each has only an index.js that describes it
│   ├── flowcode/
│   │   ├── pages/                Design list, start page, and the designer that owns the state
│   │   ├── components/           Content, CSV, and style panels, and the preview
│   │   └── lib/
│   │       ├── content.js            Turns the forms into text that phones understand
│   │       ├── rows.js               Which rows can become a code
│   │       ├── logo.js               Reads and shrinks a logo
│   │       ├── project.js            What a new design contains
│   │       └── exportCodes.js        Single and bulk downloads
│   └── flowgen/
│       ├── index.js              Its details, pages, and redirects from old addresses
│       ├── pages/
│       │   ├── Projects.jsx          Project list; rename, duplicate, delete
│       │   ├── Onboarding.jsx        Template upload; creates the project
│       │   └── Editor.jsx            Workspace; owns the editor state
│       ├── components/
│       │   ├── SampleCertificate.jsx, CertificateStack.jsx
│       │   │                         Drawings for the home page and tool card
│       │   ├── Canvas.jsx            Template and draggable, resizable fields
│       │   ├── DataPreview.jsx       One CSV row drawn over the template
│       │   ├── PreviewBar.jsx        Turns the preview on and picks the row
│       │   ├── Toolbar.jsx           Add field, upload CSV, undo, zoom
│       │   ├── PropertiesPanel.jsx   Field inspector
│       │   ├── CsvUploadModal.jsx    CSV upload and column mapping
│       │   └── ExportCheck.jsx       Asks before an unfinished export
│       └── lib/
│           ├── BulkEngine.js         Draws the template and fields of each row
│           ├── template.js           Reads images, and draws page 1 of a PDF
│           ├── project.js            What a new FlowGen project contains
│           └── geometry.js           Keeping fields on the canvas, centre snapping
├── shared/                   For every tool; must not import from modules/
│   ├── csv/csv.js            CSV reading and column matching
│   ├── editor/               Header, undo, shortcuts, saving, fonts, and row arrows of an editor
│   ├── qr/                   QR codes: making, drawing, and checking them
│   ├── files/                Upload box, downloads, and safe, unique filenames
│   ├── page/                 Page heading, messages, tab titles, scrolling
│   ├── projects/             Project list, and opening a project by its address
│   ├── export/
│   │   ├── exportPages.js        Draws many pages, then downloads a ZIP or PDF
│   │   ├── exportFiles.js        The same for files that are not drawn as pixels
│   │   ├── useExport.js          Progress and cancelling
│   │   ├── ExportButton.jsx      Button with a format menu
│   │   ├── formats.js            Export formats and the row limit
│   │   ├── GenerationProgress.jsx  Progress window
│   │   ├── encoder.js            Turns drawn pages into JPEG or PNG
│   │   ├── encode.worker.js      Does that in the background
│   │   ├── pdf.js                PDF writer
│   │   └── zip.js                ZIP writer
│   └── storage/
│       ├── projects.js           Saved projects in IndexedDB
│       ├── autosave.js           Decides when to save
│       └── useAutosave.js        Connects autosave to a page
├── pages/                    Home, tools dashboard, in-app documentation, and "page not found"
├── components/
│   ├── home/                 Certificate that visitors can try
│   ├── tools/                Tool cards for the dashboard and home page
│   ├── layout/               Navbar and footer
│   └── ui/                   shadcn-style wrappers, mostly around Radix UI
└── lib/utils.js              cn() class name helper
```

## Routes

| Path | Page | Loading |
| --- | --- | --- |
| `/` | Home | Main bundle |
| `/tools` | Tools dashboard | On demand |
| `/flowgen` | Projects; goes to `/flowgen/new` when there are none | On demand |
| `/flowgen/new` | Onboarding | On demand |
| `/flowgen/:id` | Editor | On demand |
| `/flowcode` | Designs; goes to `/flowcode/new` when there are none | On demand |
| `/flowcode/new` | Choosing what to make | On demand |
| `/flowcode/:id` | Designer | On demand |
| `/setup` | Old address, redirects to `/flowgen/new` | |
| `/editor` | Old address, redirects to `/flowgen` | |
| `/docs` | Docs | On demand |
| Anything else | NotFound | On demand |

`pdfjs-dist` is also imported only when someone uploads a PDF, because it is large.

## Data flow

### 1. Template

`readTemplate` in `template.js` turns every template into a data URL. Images are read directly. For PDFs, `pdfjs-dist` renders page 1 to a canvas at 2× scale, and the project keeps the page size in pt as `pageSize`.

`Onboarding.jsx` then stores a new project, with a small thumbnail for the project list, and opens `/flowgen/<id>`. If the browser blocks storage, it opens `/flowgen/unsaved` instead and passes the project as router state, so the user can still work and export.

### 2. Editor state

`Editor.jsx` holds the state and passes it down as props. There is no state library. The initial values come from the saved project.

| State | Shape |
| --- | --- |
| `history` | Undo steps; `history.present` is `placeholders`, the array of fields shown below |
| `csvData` | `{ headers, rows, warnings, fileName, size }`, where each row is an object keyed by header |
| `mappings` | `{ [placeholderId]: header }` |
| `filenameHeader` | Header used for filenames, or empty for the first column |
| `exportFormat` | A key of `EXPORT_FORMATS`: `"pdf"`, `"png"`, or `"combined-pdf"` |

Everything except the CSV rows is saved; see [Saving](#6-saving).

```js
{
  id: "8653ee65402438e3", // random and permanent
  key: "Name",            // shown as {{Name}}
  x: 150, y: 244,         // px, from the top left of the canvas
  width: 600, height: 80,
  fontSize: 40,
  fontFamily: "Playfair Display",
  fontWeight: "Bold",     // "Normal" | "Medium" | "Bold"
  fontStyle: "normal",    // "normal" | "italic"
  align: "center",        // "left" | "center" | "right"
  color: "#1f5a38",
  shrinkToFit: true       // missing in older projects, which means false
}
```

Changes to fields go through `setPlaceholders(update, step)`. Give related changes the same `step.group`, and undo treats them as one step: a whole drag, or typing without a pause.

### 3. Coordinates

`Canvas.jsx` fits the template to a maximum width of 900 px and reports that size to the editor. Fields are stored in these canvas pixels. Zoom is only a CSS transform, so pointer movement is divided by `zoom` before it is applied, and exports are unaffected by it. It follows the width of the window until the user picks a level, which stays until they choose **Fit to Width**.

### 4. CSV and mapping

`parseCsv` in `csv.js` reads the file with `papaparse`, which is imported on demand. It detects the separator (comma, semicolon, or tab) and the text encoding, and makes every column name unique. Problems that make the file unusable are thrown as `CsvError`, whose message is shown to the user. Smaller ones are returned as `warnings`.

`handleCsvData` in `Editor.jsx` keeps existing mappings to columns that are still present. `matchHeader` maps the other fields, ignoring case, spaces, and punctuation: it looks for the same name first, then for a column where either name contains the other.

`DataPreview.jsx` shows a row on the template with `drawFields`, the same function the export uses, so the two cannot drift apart.

### 5. Generation

If a field has no column, or there are no fields, `ExportCheck.jsx` asks first.

`runBulkGeneration` in `BulkEngine.js` does step 1 and draws the pages. `exportPages` in `shared/export` does the rest, and any tool can use it:

1. Draws the template once at twice the editor size, and loads every font needed. Canvas silently uses a fallback font if a web font has not loaded.
2. Creates one canvas of the same size and reuses it for every row.
3. For each row, copies the template and draws each field, on one line, shrunk to fit if the field asks for it, and clipped to its box.
4. Hands a copy to one of up to four workers, which encode it as PNG, or as JPEG at 95% quality for PDFs. The next row is drawn in the meantime.
5. Wraps JPEGs in minimal PDFs with `jpegsToPdf`, one per row or all in one. The page has the size of the PDF template. For images, and for PDF projects made before `pageSize` existed, it is converted from px to pt at 96 dpi.
6. Stores separate files in an uncompressed ZIP, since JPEG and PNG are already compressed, and starts the download.

Things to keep in mind when changing this:

- **The canvases use `willReadFrequently`.** It keeps them in ordinary memory. Copying pages back from the graphics card was slower than drawing them.
- **Encoding does not use `canvas.toBlob`**, except in browsers without `OffscreenCanvas`. It runs only when the page is idle, which is rare while the progress window animates.
- **Finished files are kept as blobs**, never as arrays, so the browser can store them outside the page. In a test with 500 rows, the page stayed under 200 MB while the files took 370 MB.
- **Cancelling** goes through an `AbortSignal`. Leaving the editor cancels too.

`MAX_ROWS` in `shared/export/formats.js` is the row limit. An export expected to be over 2 GB stops early with an `ExportError`.

### 6. Saving

`projects.js` keeps two stores in the `flowmint` database, both keyed by project ID:

| Store | Contents |
| --- | --- |
| `projects` | Name, thumbnail, dates, revision, page size, fields, mappings, filename column, format, and CSV filename |
| `templates` | The template as a data URL. It never changes, so autosave does not rewrite it. |

The editor saves 0.6 seconds after the last change, and at once when the user leaves the editor, hides the tab, or clicks **Save**. If the page is closed before a save finishes, the browser asks for confirmation.

Each save states the `revision` it is based on. If another tab has saved since, it is refused, so that neither tab silently overwrites the other. Renaming does not change the revision.

To change the shape of a saved project, handle older ones too: raise `DB_VERSION` and convert them in `onupgradeneeded`, or supply a default when reading.

## FlowCode

`Designer.jsx` owns the state. Undo covers the content and the design together.

`drawCode` in `shared/qr/drawing.js` turns text and a design into a list of shapes, each a path with a colour. The preview, SVG, PNG, and PDF are all made from that list in `output.js`, so they cannot differ.

- **Squares** that touch are joined into one outline, because separate squares leave thin lines between them when scaled. `outlineCells` traces them.
- **Captions** are drawn once on a canvas and traced into a path, so files look the same without the font. Load the font first with `loadCaptionFont`.
- **PDFs** hold shapes, at 300 px per inch. A logo is stored once and used by every page.
- **Scan warnings** come from `checkDesign` in `design.js`. Each rule has a test.
- **`qr.test.js`** draws 500 codes and reads them back with `jsqr`, a separate library that is not part of the app.

## External requests

| Service | Used for |
| --- | --- |
| Google Fonts | Interface and document fonts, imported in `index.css` |
| Vercel Web Analytics | Page views, via `<Analytics />` in `App.jsx` |
