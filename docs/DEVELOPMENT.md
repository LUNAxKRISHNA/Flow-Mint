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

Tests use Vitest and sit next to the code they cover, such as `src/shared/csv/csv.test.js`. They cover CSV import, saved projects, autosave, undo, snapping, filenames, and PDF and ZIP output; the interface needs the manual check below. GitHub runs lint, tests, and the build on every pull request.

## Manual check

After changing the editor or the engine, run through the main flow with the files in [`examples/`](../examples):

1. Upload the template and wait for the editor.
2. Add, rename, move, resize, duplicate, and style a field. Undo and redo a few steps.
3. Upload the CSV, check the mapping, and preview a few rows.
4. Export in all three formats. Each ZIP should contain 12 files, and the single PDF 12 pages. Start another export and cancel it.
5. Open a few files and compare them with the editor.
6. Reload the page. The fields should still be there. Add the CSV again and check that the mapping was kept.
7. Rename, duplicate, and delete a project from the list.
8. Repeat with a PDF template, and at a phone-sized width. The exported PDF should have the template's page size.
9. Zoom to 200% and scroll to every edge. Generate with a field that has no column.

## Common changes

### Add a font

1. Add it to the Google Fonts `@import` at the top of `src/index.css`. This is what loads it.
2. Add its name and category to `FONT_LIST` in `src/modules/flowgen/lib/fonts.js`. This lists it in the inspector.

Include weights 400, 500, and 700 where the font has them. `GOOGLE_FONTS_URL` in `fonts.js` is not used anywhere at the moment.

### Change the batch limit

Change `MAX_ROWS` in `src/shared/export/formats.js`. Finished files stay in the browser until the download is built, so test larger limits on a low-memory device. For real timings, use a browser window that is in view: background tabs are slowed down.

### Add a field property

1. Give it a default in `handleAddPlaceholder` in `Editor.jsx`. Fields in saved projects will not have it, so handle a missing value.
2. Add a control in `PropertiesPanel.jsx`.
3. Apply it in `drawField` or `fontOf` in `BulkEngine.js`, which covers the export and the data preview, and in `Canvas.jsx` if it should also change how the field name looks.

### Conventions

- `@/` is an alias for `src/`.
- Code that only one tool uses belongs in `src/modules/<tool>`. Move it to `src/shared` when a second tool needs it. ESLint stops shared code from importing a module.
- Import motion components as `import * as m from "framer-motion/m"`. `App.jsx` uses `LazyMotion` in strict mode, which rejects the full `motion` component.
- Theme colours are CSS variables in `src/index.css`, exposed to Tailwind in `tailwind.config.js`.

## Deployment

The build is a static site: run `npm run build` and serve `dist/`. The live version runs on Vercel.

Because routing happens in the browser, the host must serve `index.html` for paths such as `/docs` and `/flowgen`. On Vercel, the rewrite in [`vercel.json`](../vercel.json) does this. Static files still take priority over the rewrite. On another host, add the equivalent rule.
