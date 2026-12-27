# Contributing to FlowMint

Thanks for helping. Bug reports, fixes, and documentation improvements are all welcome.

[Report a bug](#report-a-bug) · [Submit a change](#submit-a-change) · [Setup](#setup) · [Manual check](#manual-check) · [Email with Gmail](#email-with-gmail) · [Common changes](#common-changes) · [Conventions](#conventions) · [Deployment](#deployment)

## Report a bug

[Open an issue](https://github.com/LUNAxKRISHNA/Flow-Mint/issues) with:

- what you did, what you expected, and what happened
- your browser and operating system
- any errors from the browser console
- the tool, and a template, CSV, or QR code content that reproduces the problem, with personal data removed

The [open issues](https://github.com/LUNAxKRISHNA/Flow-Mint/issues) are a good place to find something to work on.

## Submit a change

1. Open an issue first, unless there is one already. Keep it short. For anything large, agree on the approach there before you start.
2. Fork the repository and create a branch from `main`.
3. Follow [Setup](#setup) to run the project.
4. Keep the change focused, and match the style of the surrounding code.
5. Run `npm run lint`, `npm test`, and `npm run build`, and go through the [manual check](#manual-check).
6. Open a pull request with a few bullet points on what changed and why, and the issue number. Add screenshots for visual changes.

Commit messages are one short line with a prefix, such as `feat: add line wrapping` or `fix: handle quoted commas`. Add a few brief bullet points only if more detail is needed.

For how things should look and be worded, see [Design](docs/DESIGN.md). For how the code fits together, see [Architecture](docs/ARCHITECTURE.md).

## Setup

Use Node.js 22.13 or later; `pdfjs-dist` sets this minimum. No environment variables are needed, except to [email with Gmail](#email-with-gmail).

Fork the repository on GitHub, then:

```bash
git clone https://github.com/<your-username>/Flow-Mint.git
cd Flow-Mint
npm install
npm run dev
```

Open the URL that Vite prints, normally <http://localhost:5173>.

| Command | Purpose |
| --- | --- |
| `npm run dev` | Development server with hot reload |
| `npm run build` | Production build in `dist/` |
| `npm run preview` | Serve the production build locally |
| `npm run lint` | Run ESLint |
| `npm test` | Run the tests once |

Tests use Vitest and sit next to the code they cover, such as `src/shared/csv/csv.test.js`. They cover CSV import, emails and the order they are sent in, saved projects, tool search, autosave, undo, snapping, filenames, QR codes, PDF and ZIP output, every FlowPDF export except images, and the sizes, names, and icon files of FlowImage. Drawing images needs a browser. The interface needs the manual check below. GitHub runs lint, tests, and the build on every pull request.

## Manual check

Use the files in [`examples/`](examples). After a change to shared code, check every tool.

### FlowGen

Use `certificate-template.png` and `certificate-data.csv`:

1. Upload the template and wait for the editor.
2. Add, rename, move, resize, duplicate, and style a field. Undo and redo a few steps.
3. Upload the CSV, check the mapping, and preview a few rows.
4. Export in all three formats. Each ZIP should contain 12 files, and the single PDF 12 pages. Start another export and cancel it.
5. Open a few files and compare them with the editor.
6. Reload the page. The fields should still be there. Add the CSV again and check that the mapping was kept.
7. Rename, duplicate, and delete a project from the list.
8. Repeat with a PDF template, and at a phone-sized width. The exported PDF should have the template's page size.
9. Zoom to 200% and scroll to every edge. Generate with a field that has no column.
10. With [Gmail set up](#email-with-gmail), click **Email**. FlowMail should open with the list and one file for every row.

### FlowCode

Use `ticket-links.csv` for the last three steps:

1. Make a code for a link, a Wi-Fi network, and a business card, and scan each with a phone.
2. Change the colours, shapes, and caption, and add a logo. Undo and redo a few steps.
3. Choose a light code on a light background. A warning should appear below the preview.
4. Export as PNG, SVG, and PDF, and compare each file with the preview.
5. Reload the page. The design should still be there.
6. Switch to **From a CSV**, add the file, and choose the columns for the content and the caption. Go through the rows.
7. Export in every format. Each ZIP should contain 6 files, and the single PDF 6 pages. Scan a few codes.
8. Repeat at a phone-sized width.

### FlowPDF

Use `print-handout.pdf`:

1. Add it, then move a page by dragging, with the buttons, and with the arrow keys. Turn and remove a few, and undo.
2. Try each number of pages per sheet, with cut lines, and compare the exported PDF with the preview.
3. Merge it with a second PDF, then split it by page, by ranges, and every few pages. Check the pages in each file.
4. Add a photo from a phone, and try both page sizes. Add a watermark, and compare the export with the preview.
5. Save the pages as PNG and JPG, with pages of different sizes and directions.
6. Compress a PDF with photos at each level. Colours and direction should stay the same, and the size shown should match the file. A PDF with only text should come back unchanged.
7. Save a report with two columns, a list, and a table as Markdown, and read it next to the PDF. Copy it too. A scan should say that it has no text.
8. Export with a password, then add that file again. A wrong password should show a message, and the right one should add the file.
9. In **Edit PDF**, add a text, a photo, and a drawn signature, on an upright and a turned page. Move, resize, turn, duplicate, and remove them, with a mouse, a finger, and the keys, and undo. Compare the export with the page. Then try the same pages as images and on a sheet.
10. Visit another page and come back. The work should still be there. Closing the tab should ask first.

### FlowImage

Use a few photos from a phone, a PNG with see-through areas, and a logo:

1. Add them together with a damaged file and a PDF. A message should name both, and the others should still be added.
2. Try **Fit**, **Fill**, and **Percent**, and compare the size of the exported files with the settings.
3. Crop to 1:1, drag the frame of one image, and turn another. The export should match the preview. Undo and redo a few steps.
4. Convert to each format. A see-through image should get the chosen background as JPG.
5. Ask for 50 KB, with and without a smaller width and height. Check the sizes in the list.
6. Rename with a number and add a watermark. Phone photos should be upright and without location.
7. Export 100 photos, and cancel once. Nothing should be downloaded after a cancel.
8. Make an icon set from an SVG and from a small, wide PNG. The PNG should show two messages. Add the set to a test page and open it in a browser and on a phone.
9. Visit another page and come back. The work should still be there. Repeat at a phone-sized width.

### FlowMail

It needs the [Gmail setup](#email-with-gmail). Use a list with only your own addresses:

1. Start with a file for each person, and add a CSV with a wrong address and one that is there twice. Add the ZIP from FlowGen, and check the file of every row.
2. Format the message with every button, and format part of a field. Send a test. Check the sender, formatting, accents, and file in Gmail, in Outlook if you can, and on a phone.
3. Send the list and stop halfway. Reload, add the CSV and files again, and continue. Nobody should get the same email twice.
4. Click **Email** in a FlowGen project twice. The same mailing should open.
5. Repeat with the same files for everyone, with no files, and at a phone-sized width.

## Email with Gmail

FlowMail, and the **Email** button in FlowGen, are there only if the app has a Google client ID. To get one, in the [Google Cloud console](https://console.cloud.google.com/):

1. Create a project and turn on the **Gmail API**.
2. Set up the consent screen for external users, with the scope `https://www.googleapis.com/auth/gmail.send`. While the app is in testing, add every account that will send as a test user.
3. Create an **OAuth client ID** for a web application. Add `http://localhost:5173` and the address of your site as authorised JavaScript origins.
4. Copy `.env.example` to `.env.local` and add the ID, then restart `npm run dev`. On Vercel, add `VITE_GOOGLE_CLIENT_ID` as an environment variable and deploy again.

The ID is public, so it is fine that the page contains it. There is no client secret.

To let anyone use it, publish the app and ask Google to verify it. Until then, people see a warning, and only 100 accounts can ever use it. The privacy policy that Google asks for is at `/privacy`. If you run your own copy, change the text to fit it.

## Common changes

### Add a font

1. Add it to the Google Fonts `@import` at the top of `src/index.css`. This is what loads it.
2. Add its name and category to `FONT_LIST` in `src/shared/editor/fonts.js`. This lists it in FlowGen and FlowCode.

Include weights 400, 500, and 700 where the font has them.

### Change the batch limit

Change `MAX_ROWS` in `src/shared/export/formats.js`. Finished files stay in the browser until the download is built, so test larger limits on a low-memory device. For real timings, use a browser window that is in view: background tabs are slowed down.

### Add a field property in FlowGen

These files are in `src/modules/flowgen`.

1. Give it a default in `handleAddPlaceholder` in `pages/Editor.jsx`. Fields in saved projects will not have it, so handle a missing value.
2. Add a control in `components/PropertiesPanel.jsx`.
3. Apply it in `drawField` or `fontOf` in `lib/BulkEngine.js`, which covers the export and the data preview, and in `components/Canvas.jsx` if it should also change how the field name looks.

## Conventions

- `@/` is an alias for `src/`.
- `src/modules/registry.js` lists every tool. To add one, make a folder in `src/modules` with an `index.js`, then add it to the list. The dashboard, home page, and routes follow. A tool that is ready also needs a drawing, three steps, and a screenshot in `public/shots`.
- Code that only one tool uses belongs in `src/modules/<tool>`. Move it to `src/shared` when a second tool needs it. ESLint stops shared code from importing a module.
- Import motion components as `import * as m from "framer-motion/m"`. `App.jsx` uses `LazyMotion` in strict mode, which rejects the full `motion` component.
- Theme colours are CSS variables in `src/index.css`, exposed to Tailwind in `tailwind.config.js`.

## Deployment

The build is a static site: run `npm run build` and serve `dist/`. The live version runs on Vercel.

`scripts/prerender.js` puts the content of the home page and privacy policy into their HTML, because Google checks them without running JavaScript.

Because routing happens in the browser, the host must serve `app.html`, the page without content, for other paths such as `/docs` and `/flowgen`. On Vercel, the rewrite in [`vercel.json`](vercel.json) does this. Static files still take priority over the rewrite. On another host, add the equivalent rule.
