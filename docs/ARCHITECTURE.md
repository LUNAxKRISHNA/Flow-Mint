# Architecture

FlowMint is a single-page React app with no backend. Projects are stored in the browser with IndexedDB. CSV data and generated files stay in memory, and leave the device only if the user emails them with FlowMail.

## Overview

This shows FlowGen. [FlowCode](#flowcode), [FlowPDF](#flowpdf), [FlowImage](#flowimage), and [FlowMail](#flowmail) use the same shared parts.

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
├── prerender.jsx             Makes the HTML of a page while building, for scripts/prerender.js
├── App.jsx                   Navbar, analytics, and routes from the registry
├── index.css                 Google Fonts, theme variables, shared effects
├── modules/
│   ├── registry.js           List of tools, live and planned
│   ├── search.js             Finds tools by everyday words
│   ├── flowsheet/            Planned; has only an index.js that describes it
│   ├── flowmail/
│   │   ├── pages/                Mailing list, start page, and the workspace that owns the state
│   │   ├── components/           List, message, and file panels, and the panel that checks and sends
│   │   └── lib/
│   │       ├── files.js              Opens ZIP files, and finds the file of each row
│   │       ├── html.js               Fonts and sizes, fields in formatted text, and the plain text copy
│   │       ├── message.js            Fills in the fields and builds an email
│   │       ├── gmail.js              Google sign-in, sending, and what errors mean
│   │       ├── batch.js              Who gets an email, and sending one after the other
│   │       ├── useEmails.js          Runs a batch and keeps what the page shows
│   │       └── mailing.js            What a new mailing contains
│   ├── flowimage/
│   │   ├── pages/Workspace.jsx   Owns the state, and shows the start page or one of two work pages
│   │   ├── components/           Work pages for images and icons, lists, settings, and previews
│   │   └── lib/
│   │       ├── plan.js               Works out the crop and size of every image
│   │       ├── process.js, canvas.js Draw and save an image
│   │       ├── compress.js           Finds the best quality below a file size
│   │       ├── stripPng.js           Takes hidden details out of a PNG
│   │       ├── names.js, types.js    Filenames and file formats
│   │       ├── image.worker.js, jobs.js, imagePool.js
│   │       │                         Do the work in the background, a few images at a time
│   │       ├── addImages.js, exportBatch.js
│   │       │                         Read and check new images, and download the results
│   │       ├── usePreview.js         Draws the selected image before and after
│   │       ├── icons.js, drawIcons.js
│   │       │                         Plan, draw, and download an icon set
│   │       └── settings.js, tasks.js, session.js
│   │                                 Starting and remembered settings, tasks, and kept work
│   ├── flowcode/
│   │   ├── pages/                Design list, start page, and the designer that owns the state
│   │   ├── components/           Content, CSV, and style panels, and the preview
│   │   └── lib/
│   │       ├── content.js            Turns the forms into text that phones understand
│   │       ├── rows.js               Which rows can become a code
│   │       ├── logo.js               Reads and shrinks a logo
│   │       ├── project.js            What a new design contains
│   │       └── exportCodes.js        Single and bulk downloads
│   ├── flowpdf/
│   │   ├── pages/Workspace.jsx   Upload and work page; owns the state
│   │   ├── components/           File and page list, settings, and the preview
│   │   └── lib/
│   │       ├── files.js              Opens PDFs and photos, and applies the limits
│   │       ├── writePhoto.js         Turns a photo into a PDF
│   │       ├── unlock.js, lock.js    Opens locked PDFs, and checks a new password
│   │       ├── writeMark.js          Writes the watermark
│   │       ├── items.js, drawText.js, useDrawings.js
│   │       │                         Texts, images, and signatures that are added to a page
│   │       ├── signature.js          Makes a signature from lines or a photo
│   │       ├── pages.js              Moving and turning pages
│   │       ├── sheet.js              Works out where each page goes
│   │       ├── split.js              Works out which pages go in which file
│   │       ├── source.js             Opens files for writing, and finds form fields and stamps
│   │       ├── writeSheets.js        Writes print sheets
│   │       ├── writePages.js         Writes merged and split PDFs
│   │       ├── pdf.worker.js, pdfWorker.js, exportPdfs.js
│   │       │                         Do that in the background, then download it
│   │       ├── images.js, exportImages.js
│   │       │                         Plans and draws page images, then downloads them
│   │       ├── pictures.js           Draws the small pictures of pages
│   │       ├── session.js            Keeps the work while another page is open
│   │       └── testPdfs.js           Makes PDFs for the tests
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
│       │   └── ExportCheck.jsx       Asks before an unfinished export or email
│       └── lib/
│           ├── BulkEngine.js         Draws the template and fields of each row
│           ├── template.js           Reads images, and draws page 1 of a PDF
│           ├── project.js            What a new FlowGen project contains
│           └── geometry.js           Keeping fields on the canvas, centre snapping
├── shared/                   For every tool; must not import from modules/
│   ├── csv/csv.js            CSV reading and column matching
│   ├── mail/handoff.js       Gives finished files to FlowMail; holds the Google client ID
│   ├── editor/               Header, undo, shortcuts, saving, kept work, fonts, settings controls, and row arrows of an editor
│   ├── images/photo.js       Redraws a photo upright and without hidden details
│   ├── watermark/            Settings, place, and drawing of a watermark
│   ├── qr/                   QR codes: making, drawing, and checking them
│   ├── pdf/pdfjs.js          Opens PDFs, for reading and drawing them
│   ├── files/                Upload box, downloads, file sizes, and safe, unique filenames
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
├── pages/                    Home, tools dashboard, in-app documentation, privacy policy, and "page not found"
├── components/
│   ├── tools/                Tool cards for the dashboard, and planned tools on the home page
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
| `/flowpdf` | Merge, split, compress, and print sheets | On demand |
| `/flowimage` | Changing images, and icon sets | On demand |
| `/setup` | Old address, redirects to `/flowgen/new` | |
| `/editor` | Old address, redirects to `/flowgen` | |
| `/docs` | Docs | On demand |
| Anything else | NotFound | On demand |

`pdfjs-dist` is also imported only when someone uploads a PDF, and `@cantoo/pdf-lib` only when someone exports, unlocks a PDF, or adds a photo in FlowPDF, because they are large. Scans and some fonts need extra files from `pdfjs-dist`, which `shared/pdf/pdfjs.js` downloads when a PDF uses them.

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
| `projects` | Name, thumbnail, dates, revision, page size, fields, mappings, filename column, format, and CSV filename. For FlowMail, also the message and codes for the rows that were emailed |
| `templates` | The template as a data URL. It never changes, so autosave does not rewrite it. |

The editor saves 0.6 seconds after the last change, and at once when the user leaves the editor, hides the tab, or clicks **Save**. If the page is closed before a save finishes, the browser asks for confirmation.

Each save states the `revision` it is based on. If another tab has saved since, it is refused, so that neither tab silently overwrites the other. Renaming and recording an email do not change the revision.

To change the shape of a saved project, handle older ones too: raise `DB_VERSION` and convert them in `onupgradeneeded`, or supply a default when reading.

## FlowCode

`Designer.jsx` owns the state. Undo covers the content and the design together.

`drawCode` in `shared/qr/drawing.js` turns text and a design into a list of shapes, each a path with a colour. The preview, SVG, PNG, and PDF are all made from that list in `output.js`, so they cannot differ.

- **Squares** that touch are joined into one outline, because separate squares leave thin lines between them when scaled. `outlineCells` traces them.
- **Captions** are drawn once on a canvas and traced into a path, so files look the same without the font. Load the font first with `loadCaptionFont`.
- **PDFs** hold shapes, at 300 px per inch. A logo is stored once and used by every page.
- **Scan warnings** come from `checkDesign` in `design.js`. Each rule has a test.
- **`qr.test.js`** draws 500 codes and reads them back with `jsqr`, a separate library that is not part of the app.

## FlowPDF

`Workspace.jsx` owns the state. Undo covers the pages and all settings together, including what to do. Nothing is stored; `session.js` keeps the state in memory while another page is open.

`planSheets` in `sheet.js` works out the place of every page, in pt from the top left. The preview and the export both use that plan, so they cannot differ.

- **`pdfjs-dist` reads and draws, `@cantoo/pdf-lib` writes.** Pictures are drawn only for pages on screen, two at a time.
- **`writeSheets.js` does not use `embedPages`** of the library. That fails on blank pages, stores each page twice, and leaves out form fields. Each page is copied as one form object instead, and `placeMatrix` turns and scales it.
- **Form fields and stamps** are separate from the page in a PDF. They are drawn on top if they are meant for printing. Values without a drawing get one first.
- **`writePages.js` copies whole pages** for merging and splitting. A copied link brings the page it leads to along, even if nobody can see it. Someone could then share a hidden page without knowing, so pages that are not in the file are taken out of reach first. A test checks this.
- **Form fields become part of the page** in merged and split files, because two files can use the same field names.
- **A photo becomes a PDF when it is added**, so everything else treats it like one. It has two pages with the same picture, on A4 and in the shape of the photo, and `photoPage` chooses which one counts. The photo is redrawn first, which turns it upright and drops hidden details such as the location.
- **A locked PDF is replaced by an unlocked copy.** Only the copy is kept, in memory, and the password is not kept at all. `removeLock` clears old tables that `@cantoo/pdf-lib` leaves behind, because they still call the copy encrypted.
- **`placeMark` in `watermark.js`** places the watermark for the preview and the export. Its text is made of shapes, like captions in FlowCode, so every script works. Each PDF stores it once.
- **What people add to a page** is in `page.items`, so undo and turning work without extra code. A place is measured from the middle of the page, before the page is turned. `placeItem` in `items.js` gives the place for the editor, the preview, and every export. `useDrawings` gives what to draw there. Items with the same image share one drawing, and each PDF stores that once. Added text becomes shapes too, so it cannot be selected.
- **Editing, Markdown, compressing, watermarking, and locking** keep every file apart, with `pagesByFile`. All except Markdown use the same export as a split.
- **`shrinkPhotos.js` compresses** by drawing the photos again as smaller JPGs, just before a PDF is saved. The size it allows is for a photo that fills the longest page, whatever its size on the page. It skips kinds whose look could change, such as CMYK, masks, and inverted pictures. A file that would save less than 5% or 20 KB is given back unchanged, unless something else was changed too.
- **Markdown is worked out from the layout**, on the page itself. `readText.js` gets the text pieces and their places from `pdfjs-dist`. `textLines.js` joins them into lines, puts columns in order, and takes out repeated headers. `markdown.js` finds paragraphs, headings, lists, and tables. The file is opened once more for this, because `pdfjs-dist` gives the names of fonts, which tell what is bold, only if asked when opening.
- **A new password** is component state and not part of the undo history or the kept work. Files are encrypted with AES-256.
- **Page images are drawn by `pdfjs-dist` on the page itself**, a few at a time, while workers turn them into PNG or JPG. Images over 16 million pixels are made smaller, because Safari cannot draw them.
- **Every PDF export runs in a worker**, which is stopped when the user cancels.
- **`writeSheets.test.js`** reads the sheets back and compares the place of the text with the original, for every direction, with and without cropping.

## FlowImage

`Workspace.jsx` owns the state. Undo covers the list of images, the edits of each one, and all settings together. Images are not stored; the settings are, in `localStorage`, without the watermark image.

`planImage` in `plan.js` turns the size of an image, its edits, and the settings into a crop and a final size. The frame in the preview uses the same plan.

- **`processImage` makes every finished image**, for the preview and the export, so they cannot differ. The order is fixed: turn and crop, resize, watermark, convert and compress.
- **It runs in workers**, up to four at a time. Each reads the file itself, so the page only holds small pictures. In browsers without `OffscreenCanvas`, the same code runs on the page.
- **Cancelling and new settings stop the worker**, because a running job cannot be interrupted.
- **Hidden details are gone because every image is drawn again.** PNG is the exception: if nothing else changes, `stripPng` keeps the original picture data when that is smaller, and copies only the parts that decide how it looks.
- **A result larger than the original** is saved again at a lower quality, if the format stays the same.
- **`drawSmooth` halves an image step by step**, because browsers skip pixels when they shrink by more than that at once.
- **An SVG logo is loaded as an image**, where browsers run no scripts and load nothing from the internet. It gets a size first, because some browsers cannot draw it without one.
- **The ICO holds three PNG files** with a short header, so no library is needed.

## FlowMail

The page calls the Gmail API itself, so there is still no server. The tool is in the registry only if `VITE_GOOGLE_CLIENT_ID` is set, and Google is contacted only once a mailing opens.

`sendEmails` in `batch.js` sends the emails in order, 1.5 seconds apart, and at most `MAX_EMAILS` in one go.

- **Nobody gets an email twice by accident.** Each one is recorded as `unsure` before it is sent and as `sent` after. If the page closes or the connection drops in between, it stays unsure, and is only sent again if the user asks. A lock stops two tabs from sending at once.
- **Work from FlowGen is handed over in memory.** FlowGen makes the files with `makeDocuments`, calls `handToMail`, and opens `/flowmail/new`. The files are in the order of the rows, so they are not matched by name. Each project always opens the same mailing, which knows who got an email. Other tools can do the same.
- **Files that the user adds are matched by name** in `matchFiles`, which repeats how FlowGen names files. If two files fit equally well, neither is used, because a wrong guess would go to the wrong person.
- **The message is HTML from the text editor** (Tiptap), with styles on each element, because email apps ignore style sheets. Every email also has a plain text copy. `fillHtml` escapes the values of the CSV, so they never become HTML.
- **Only fonts that devices already have** are offered, because most email apps do not load web fonts.
- **Errors have a `kind`** in `gmail.js`, which decides whether to skip the row, wait, or stop.
- **Emails use the plain JSON address of the API.** Google's upload address does not let a page read error replies, so every error would look like a lost connection.
- **The record holds a short code for each address**, not the address. It is not secret: someone who has an address can check whether it is there.
- **The sign-in is kept in memory only**, lasts about an hour, and can send but not read. It does not tell FlowMint which account was chosen.

## External requests

| Service | Used for |
| --- | --- |
| Google Fonts | Interface and document fonts, imported in `index.css` |
| Google sign-in (`accounts.google.com`) | Permission to send email, loaded when a mailing opens |
| Gmail API (`gmail.googleapis.com`) | Sending emails and their files, only when the user asks |
| Vercel Web Analytics | Page views, via `<Analytics />` in `App.jsx` |

The privacy policy in `src/pages/Privacy.jsx` lists all of these, and everything that is saved. Update it, and its date, in the same pull request as a change to either.
