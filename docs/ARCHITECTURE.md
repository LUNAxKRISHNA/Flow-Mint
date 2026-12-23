# Architecture

FlowMint is a single-page React app with no backend. Projects are stored in the browser with IndexedDB. CSV data and generated files stay in memory.

## Overview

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
    B --> Z[ZIP download]
```

## Source layout

```text
src/
├── main.jsx                  Entry point
├── App.jsx                   Routes, navbar, analytics
├── index.css                 Google Fonts, theme variables, shared effects
├── pages/
│   ├── Home.jsx              Landing page
│   ├── Projects.jsx          Project list; rename, duplicate, delete
│   ├── Onboarding.jsx        Template upload; converts PDFs to images
│   ├── Editor.jsx            Workspace; owns the editor state
│   └── Docs.jsx              In-app documentation
├── components/
│   ├── editor/
│   │   ├── Canvas.jsx            Template and draggable, resizable fields
│   │   ├── DataPreview.jsx       One CSV row drawn over the template
│   │   ├── PreviewBar.jsx        Turns the preview on and picks the row
│   │   ├── Toolbar.jsx           Add field, upload CSV, undo, zoom
│   │   ├── PropertiesPanel.jsx   Field inspector
│   │   ├── CsvUploadModal.jsx    CSV upload and column mapping
│   │   └── GenerationProgress.jsx
│   ├── landing/              Landing page sections and scroll animations
│   ├── layout/               Navbar and footer
│   └── ui/                   shadcn-style wrappers, mostly around Radix UI
├── constants/fonts.js        Fonts offered in the inspector
└── lib/
    ├── BulkEngine.js         Rendering, PDF writing, ZIP creation
    ├── csv.js                CSV reading and column matching
    ├── geometry.js           Keeping fields on the canvas, centre snapping
    ├── history.js            Undo and redo
    ├── useEditorShortcuts.js Keyboard shortcuts
    ├── projects.js           Saved projects in IndexedDB
    ├── autosave.js           Decides when to save
    ├── useAutosave.js        Connects autosave to the editor
    └── utils.js              cn() class name helper
```

## Routes

| Path | Page | Loading |
| --- | --- | --- |
| `/` | Home | Main bundle |
| `/setup` | Onboarding | On demand |
| `/flowgen` | Projects; goes to `/setup` when there are none | On demand |
| `/flowgen/:id` | Editor | On demand |
| `/editor` | Old address, redirects to `/flowgen` | |
| `/docs` | Docs | On demand |

`pdfjs-dist` is also imported only when someone uploads a PDF, because it is large.

## Data flow

### 1. Template

`Onboarding.jsx` turns every template into a data URL. Images are read directly. For PDFs, `pdfjs-dist` renders page 1 to a canvas at 2× scale. The scan progress and log lines are decorative; no analysis takes place.

The page then stores a new project, with a small thumbnail for the project list, and opens `/flowgen/<id>`. If the browser blocks storage, it opens `/flowgen/unsaved` instead and passes the project as router state, so the user can still work and export.

### 2. Editor state

`Editor.jsx` holds the state and passes it down as props. There is no state library. The initial values come from the saved project.

| State | Shape |
| --- | --- |
| `history` | Undo steps; `history.present` is `placeholders`, the array of fields shown below |
| `csvData` | `{ headers, rows, warnings, fileName, size }`, where each row is an object keyed by header |
| `mappings` | `{ [placeholderId]: header }` |
| `filenameHeader` | Header used for filenames, or empty for the first column |
| `exportFormat` | `"pdf"` or `"png"` |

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

`Canvas.jsx` fits the template to a maximum width of 900 px and reports that size to the editor. Fields are stored in these canvas pixels. Zoom is only a CSS transform, so pointer movement is divided by `zoom` before it is applied, and exports are unaffected by it.

### 4. CSV and mapping

`parseCsv` in `csv.js` reads the file with `papaparse`, which is imported on demand. It detects the separator (comma, semicolon, or tab) and the text encoding, and makes every column name unique. Problems that make the file unusable are thrown as `CsvError`, whose message is shown to the user. Smaller ones are returned as `warnings`.

`handleCsvData` in `Editor.jsx` keeps existing mappings to columns that are still present. `matchHeader` maps the other fields, ignoring case, spaces, and punctuation: it looks for the same name first, then for a column where either name contains the other.

`DataPreview.jsx` shows a row on the template with `drawFields`, the same function the export uses, so the two cannot drift apart.

### 5. Generation

`runBulkGeneration` in `BulkEngine.js`:

1. Loads the template and every font needed. Canvas silently uses a fallback font if a web font has not loaded.
2. Creates one canvas at twice the editor size and reuses it for every row.
3. For each row, draws the template and then each field, on one line, shrunk to fit if the field asks for it, and clipped to its box.
4. Encodes the canvas. PNG output is used directly. PDF output is a JPEG at 95% quality, wrapped by `jpegToPdf` in a minimal single-page PDF, with the page size converted from px to pt at 96 dpi.
5. Yields to the browser every five rows so the progress window can update.
6. Stores all files in an uncompressed ZIP, since JPEG and PNG are already compressed, and starts the download.

All generated files are held in memory until the ZIP is built. The limit of 100 rows is enforced in `handleGenerate`, and the CSV dialog also warns about it.

### 6. Saving

`projects.js` keeps two stores in the `flowmint` database, both keyed by project ID:

| Store | Contents |
| --- | --- |
| `projects` | Name, thumbnail, dates, revision, fields, mappings, filename column, format, and CSV filename |
| `templates` | The template as a data URL. It never changes, so autosave does not rewrite it. |

The editor saves 0.6 seconds after the last change, and at once when the user leaves the editor, hides the tab, or clicks **Save**. If the page is closed before a save finishes, the browser asks for confirmation.

Each save states the `revision` it is based on. If another tab has saved since, it is refused, so that neither tab silently overwrites the other. Renaming does not change the revision.

To change the shape of a saved project, handle older ones too: raise `DB_VERSION` and convert them in `onupgradeneeded`, or supply a default when reading.

## External requests

| Service | Used for |
| --- | --- |
| Google Fonts | Interface and document fonts, imported in `index.css` |
| Vercel Web Analytics | Page views, via `<Analytics />` in `App.jsx` |
