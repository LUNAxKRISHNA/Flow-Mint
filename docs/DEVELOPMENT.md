# Development

## Setup

Use Node.js 22.13 or later; `pdfjs-dist` sets this minimum. No environment variables are needed.

```bash
npm install
npm run dev
```

| Command | Purpose |
| --- | --- |
| `npm run dev` | Development server with hot reload |
| `npm run build` | Production build in `dist/` |
| `npm run preview` | Serve the production build locally |
| `npm run lint` | Run ESLint |
| `npm test` | Run the tests once |

Tests use Vitest and sit next to the code they cover, such as `src/lib/csv.test.js`. They cover CSV import, saved projects, autosave, undo, snapping, filenames, and PDF output; the interface needs the manual check below. GitHub runs lint, tests, and the build on every pull request.

## Manual check

After changing the editor or the engine, run through the main flow with the files in [`examples/`](../examples):

1. Upload the template and wait for the editor.
2. Add, rename, move, resize, duplicate, and style a field. Undo and redo a few steps.
3. Upload the CSV, check the mapping, and preview a few rows.
4. Export as PDF and as PNG. Each ZIP should contain 12 files.
5. Open a few files and compare them with the editor.
6. Reload the page. The fields should still be there. Add the CSV again and check that the mapping was kept.
7. Rename, duplicate, and delete a project from the list.
8. Repeat with a PDF template, and at a phone-sized width.

## Common changes

### Add a font

1. Add it to the Google Fonts `@import` at the top of `src/index.css`. This is what loads it.
2. Add its name and category to `FONT_LIST` in `src/constants/fonts.js`. This lists it in the inspector.

Include weights 400, 500, and 700 where the font has them. `GOOGLE_FONTS_URL` in `fonts.js` is not used anywhere at the moment.

### Change the batch limit

The number 100 appears in `handleGenerate` in `src/pages/Editor.jsx` and in `src/components/editor/CsvUploadModal.jsx`. Change both, along with their messages. Every file is kept in memory until the ZIP is built, so test larger limits on a low-memory device.

### Add a field property

1. Give it a default in `handleAddPlaceholder` in `Editor.jsx`. Fields in saved projects will not have it, so handle a missing value.
2. Add a control in `PropertiesPanel.jsx`.
3. Apply it in `drawField` or `fontOf` in `BulkEngine.js`, which covers the export and the data preview, and in `Canvas.jsx` if it should also change how the field name looks.

### Conventions

- `@/` is an alias for `src/`.
- Import motion components as `import * as m from "framer-motion/m"`. `App.jsx` uses `LazyMotion` in strict mode, which rejects the full `motion` component.
- Theme colours are CSS variables in `src/index.css`, exposed to Tailwind in `tailwind.config.js`.

## Deployment

The build is a static site: run `npm run build` and serve `dist/`. The live version runs on Vercel.

Because routing happens in the browser, the host must serve `index.html` for paths such as `/docs` and `/flowgen`. On Vercel, the rewrite in [`vercel.json`](../vercel.json) does this. Static files still take priority over the rewrite. On another host, add the equivalent rule.
