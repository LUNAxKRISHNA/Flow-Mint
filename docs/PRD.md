# Product requirements

What FlowMint is for, what it does today, and what comes next. For how it is built, see [Architecture](ARCHITECTURE.md); for how it looks, see [Design](DESIGN.md).

| | |
| --- | --- |
| **Status** | Draft for discussion |
| **Updated** | 24 December 2026 |
| **Live** | <https://k-flowmint.vercel.app> |

- [Summary](#summary)
- [Who it is for](#who-it-is-for)
- [Goals and limits](#goals-and-limits)
- [What exists today](#what-exists-today)
- [Known problems](#known-problems)
- [Agreed next](#agreed-next)
- [Module specifications](#module-specifications)
- [Proposed for FlowGen](#proposed-for-flowgen)
- [Order of work](#order-of-work)
- [Quality requirements](#quality-requirements)
- [Measuring success](#measuring-success)
- [Decisions](#decisions)
- [Open questions](#open-questions)

## Summary

FlowMint is a set of small tools for repetitive document work that runs entirely in the browser. There is no account and no server, so files never leave the user's device, unless the user emails them with their own Gmail account.

The first tool, **FlowGen**, turns one template and a CSV into a finished document per row. The next step is to turn FlowMint into a hub, where new tools share the same upload, data, storage, and export parts.

## Who it is for

Anyone who needs one of the tools, and mainly students and event organisers. The jobs below are assumptions that have not been checked with users.

| Who | Job | What matters most |
| --- | --- | --- |
| Students | Certificates, badges, and posters for clubs, fests, and projects | Free, no account, works on a phone |
| Event and course organisers | Certificates for every participant | Correct names, a quick first result |
| Schools and colleges | Certificates, ID cards, and letters for a class | Privacy of student data, printing |
| Small teams | Badges, invitations, vouchers | Reusing last month's project |

They know spreadsheets but not design software, and often work on an ordinary laptop.

## Goals and limits

**Goals**

1. Someone new can go from a template to a correct batch without reading a guide.
2. Nothing is lost: work survives a refresh, and problems in the data are visible before the export.
3. User files stay on the device, unless the user chooses to email them.
4. A new tool can be added without copying code from another.

**Out of scope for now:** accounts, cloud sync, and certificate verification. Each needs a server, which would change the privacy promise. Excel files are also left out: CSV is the only data format, and spreadsheet apps can save to it. Fonts for non-Latin scripts are not planned; filenames already keep every script.

## What exists today

### FlowGen

| Step | Requirements met |
| --- | --- |
| **Template** | PNG, JPG, WebP, or the first page of a PDF. Clear messages for locked, damaged, and unsupported files. |
| **Fields** | Add, drag, resize, rename, duplicate, and delete. Centre snapping, arrow keys, undo and redo. |
| **Style** | 12 fonts, size, weight, italic, alignment, colour, and shrink to fit. |
| **Data** | CSV with commas, semicolons, or tabs, in common encodings. Warns about unnamed, repeated, and extra columns. |
| **Mapping** | Columns matched to fields by name, with a sample value and a count of empty rows. |
| **Preview** | Any row on the template, drawn by the same code as the export. |
| **Export** | A ZIP of PDFs, a ZIP of PNGs, or a single PDF. Up to 500 rows and 2 GB, with progress and cancel. PDFs keep the page size of a PDF template. Asks first if a field has no column. |
| **Filenames** | Taken from a chosen column, keeping letters of every script. Repeated names are numbered. |
| **Email** | Opens the finished files and the list in FlowMail. Each project keeps its own mailing. |

### Projects

- Projects save themselves in the browser, and can be renamed, duplicated, and deleted.
- Two tabs cannot overwrite each other.
- CSV rows are not saved, because they often hold personal details. Mappings are kept.
- If the browser blocks storage, the user can still work and export.

### Hub

- A list of tools ([`registry.js`](../src/modules/registry.js)) provides the routes, dashboard, and home page. FlowGen, FlowCode, FlowPDF, and FlowImage are live; FlowSheet is marked **Coming soon**.
- The dashboard at `/tools` shows recent projects and every tool.
- CSV reading, export, storage, and filenames are shared code.
- The home page gives every live tool the same space: a tile with a drawing at the top, then a screenshot with three steps.
- The upload box is shared, and every page has its own title.

## Known problems

Not checked yet: FlowCode with real phones, on screen and on paper (**C-M2**), FlowImage in Firefox and on a phone, its icon sets on a real website (**I-M12**), and any tool in Safari itself. Its engine, WebKit, was tested on Windows, where the page sometimes crashed after several 500-row exports in a row. The cause is not known.

These problems were found and fixed on 23 December 2026. B1 to B5 are in [pull request 14](https://github.com/LUNAxKRISHNA/Flow-Mint/pull/14).

| ID | Problem | Now |
| --- | --- | --- |
| **B6** | Resizing stretched a field beyond the template. | It stops at the edge, and so do new fields and larger text. Older stretched fields are corrected when resized. |
| **B7** | An unknown address showed only the navbar. | A "page not found" screen links to the tools and the home page. |
| **B8** | The home page promised Excel, DOCX, and columns mapped by dragging. | The home page and the in-app docs describe only what works, without invented figures. |
| **B9** | Fields could not be selected with the keyboard. | Tab reaches each field, and Enter renames it. |
| **B10** | The CSV window ignored dropped files. | A dropped CSV is read. A file dropped beside the box no longer replaces the page. |
| **B11** | The CSV window used unclear words and an invented time estimate. | Plain words and real counts. |
| **B12** | The upload page waited four seconds for an animation. | The editor opens as soon as the template is ready. |
| **B13** | Every page had the same title, and links had no description. | Each page has a title, and shared links show a description and image. |
| **B14** | Most animations ignored the reduced-motion setting. | They stop when it is on. |

Low contrast, very small labels, and a faint focus ring from the [design guide](DESIGN.md) were fixed along with them.

## Agreed next

| Order | Module | What it is for |
| --- | --- | --- |
| 1 | **FlowGen** | Documents from a template and a CSV. Live. |
| 2 | **FlowCode** | QR codes, one at a time or in bulk. Live. |
| 3 | **FlowPDF** | Rearranging PDFs and preparing them for printing. Live. |
| 4 | **FlowImage** | Changing many images at once, and making icon sets. Live. |
| 5 | **FlowSheet** | Cleaning up a list before using it |
| 6 | **FlowMail** | A personal email and file for everyone on a list, from the user's own Gmail. Live on sites with a Google client ID. |

The tools dashboard came first, because every new module uses it.

### Tools dashboard

Built on 24 December 2026.

`/tools` becomes the home of every tool: the place to pick one, or to carry on with saved work. The home page at `/` explains FlowMint to new visitors.

**What the page shows, from top to bottom**

| Part | What it shows |
| --- | --- |
| **Heading** | What the page is for, in one sentence, and that files stay on the device |
| **Recent projects** | The 6 projects edited last, from every tool: picture, name, tool, and date. Hidden when there are none. |
| **All tools** | One card per tool: number, icon, name, one sentence, and category. Live tools come first. Planned ones are blurred, say **Coming soon**, and cannot be opened. |
| **Search and categories** | Shown only once 5 tools are live, because a shorter list can be read at a glance |

There are three categories: **Create** (FlowGen, FlowCode), **Prepare** (FlowPDF, FlowImage, FlowSheet), and **Send** (FlowMail).

**What people can do**

- Open a live tool or a recent project with one click.
- Rename, duplicate, or delete a recent project, as in the FlowGen list. Each tool keeps its own full list.
- Search by name, description, or everyday words, such as "merge" for FlowPDF.

If the browser blocks storage, the tools still open, and a message explains why there are no projects.

**What changes elsewhere**

- The home page comes from the tool list. The navbar gets one **Tools** link instead of a link per tool.
- Each tile at the top of the home page goes straight to the start of its tool, so the first result does not take longer.
- The "page not found" screen links to the dashboard.

**Done when** a tool added to the list appears everywhere without editing another page, and existing links and projects still work. The [specification](#tools-dashboard-specification) has the details.

### FlowCode

Built on 24 December 2026.

Designs QR codes, one at a time or in bulk from a CSV. It uses the shared parts for data, storage, and export, which proves that the hub works.

**One code**

- Type a link or text, or fill in a short form for Wi-Fi or a business card.
- A business card holds a name, job title, company, phone, email, and website. Scanning it saves the contact, also without internet. Social profiles use the link option.
- The preview updates with every change.
- The design is saved as a project. Reopen it, change anything, and export again as often as needed.
- Duplicate a design to try another version, with undo and redo while editing.

**Many codes**

- Upload a CSV, then choose the column with the content and the one for filenames.
- One design applies to every row, and any row can be previewed.
- A single design can be used for a CSV without starting again.

**Customisation, the same for both**

| Setting | Options |
| --- | --- |
| **Colour** | Code and background colours, or a transparent background |
| **Shape** | Square, rounded, or round dots, and a separate style for the corners |
| **Logo** | An image in the middle, with adjustable size and spacing |
| **Caption** | Text below the code, with font, size, and colour. In bulk it can come from a column. |
| **Size** | Width in pixels, and the empty margin around the code |
| **Error correction** | Four levels. Raised automatically when a logo is added. |

- A warning appears when a design may not scan, such as with close colours, a large logo, or a narrow margin.
- Export one code as PNG, SVG, or PDF, and many as a ZIP or a single PDF.

**Limits:** the content is stored in the code itself, so a printed code cannot be pointed to a new link later. That would need a server. CSV rows are not saved, as in FlowGen, but the content of a single code is, including a Wi-Fi password. The page needs to say so.

**Done when** a single code can be reopened, changed, and exported again; every code from a 500-row file can be scanned; designs without a warning scan on a phone; and no code was copied from FlowGen.

### FlowPDF, FlowImage, and FlowSheet

The order is agreed. The [specifications](#module-specifications) say exactly what each one delivers, as a draft to confirm before it starts.

| Module | First version | Size |
| --- | --- | --- |
| **FlowPDF** | Merge PDFs and photos, split and reorder pages, make print sheets and page images, make files smaller, save text as Markdown, and add text, images, signatures, watermarks, and passwords | L |
| **FlowImage** | Resize, compress, convert, crop, rename, and watermark many images, and turn a logo into an icon set | L |
| **FlowSheet** | Open a CSV, fix duplicates, name capitals, and empty cells, then save it as a CSV | M |

### FlowMail

- The user adds a CSV, writes one message with fields, and chooses a file for each person, the same files for everyone, or none.
- The message can have fonts, sizes, colours, bold, italic, underline, strikethrough, alignment, lists, and links. No pictures inside the message yet.
- FlowGen can open it with its files and list, without new uploads.
- Every email can be looked at first, and a test can be sent.
- The limits are shown on entering FlowMail, and only **OK** closes them. They show again when the site is reloaded.
- At most 500 rows, 400 emails at a time, and 15 MB of files per email. Sending can be stopped and continued, and does not repeat emails.
- The message and a record of who got it are saved. The list and files are not.

**Not checked yet:** sending with real Gmail accounts, and Google's approval, which is needed before anyone can use it without a warning.

## Module specifications

What the dashboard and each new module must deliver, and how to tell that it works.

- An **artifact** is something that must exist when the work ships: a file the user receives, a screen, a piece of code, or a document.
- A **measure** is a component with a number to meet and a way to check it.

The limits and targets are proposals. None has been measured yet, except the sizes given as today's values. Confirm them with a first working version, on an ordinary laptop in current Chrome, and note the laptop used.

### Every module

**Artifacts**

| ID | Artifact | What it is exactly |
| --- | --- | --- |
| **A1** | Tool entry | `src/modules/<name>/index.js`, added to `registry.js`. Holds the number, name, one-sentence description, category, icon, search words, pages, and redirects. A tool without pages shows as **Coming soon**. The four planned tools already have their folder and entry. |
| **A2** | Pages | React pages in `src/modules/<name>/pages`, loaded only when opened, each with its own title |
| **A3** | Logic | Plain functions in `src/modules/<name>/lib`, without React, so that they can be tested |
| **A4** | Automatic tests | A `.test.js` file next to each logic file, run by GitHub on every pull request |
| **A5** | Test files | Small sample inputs without real personal data, including damaged and unusual ones |
| **A6** | Guides | A section in the user guide and the in-app docs, the new files in the architecture guide, and one screenshot |

**Measures**

| ID | Component | Target | How to check |
| --- | --- | --- | --- |
| **M1** | Privacy | 0 requests that contain a file, its name, or its data | Watch the browser's network list during a full run |
| **M2** | First load | The main file grows by 2 kB or less per module (130 kB today, compressed) | Build output |
| **M3** | Module size | 60 kB or less compressed for its own code. Large libraries load only when used. | Build output |
| **M4** | Small screens | Every step works at 360 px wide with no sideways scrolling of the page | Full run at 360, 768, and 1280 px |
| **M5** | Keyboard | Every step works without a mouse | Full run with the keyboard only |
| **M6** | Cancel | Stops within 1 second, and nothing is downloaded | Cancel halfway through the largest job |
| **M7** | Errors | Every damaged test file gives a message that says what to do. 0 blank screens. | Open every file from A5 |
| **M8** | Browsers | A full run passes in Chrome, Edge, Firefox, and Safari, and on one real phone | By hand, before release |

### Tools dashboard specification

[Tools dashboard](#tools-dashboard) describes the page. It is not a module, but every module depends on it. M1 to M8 apply to it too.

**Artifacts**

| ID | Artifact | What it is exactly |
| --- | --- | --- |
| **D-A1** | Dashboard page | `/tools`, in `src/pages/Tools.jsx` |
| **D-A2** | Full tool list | `registry.js` with every detail from A1, plus search words. Planned tools have an entry without pages. |
| **D-A3** | Tool card | One card for the dashboard and the home page |
| **D-A4** | Project card | The card, menu, and rename and delete windows from the FlowGen list, moved to shared code |
| **D-A5** | Tool name in projects | A `tool` value in every saved project. Projects without one belong to FlowGen. Each tool lists only its own; today the list returns every project. |
| **D-A6** | Shared page parts | The page layout and error screen that every new module uses. The upload box exists, in `src/shared/files/FileDrop.jsx`. |
| **D-A7** | Not found page | Exists, in `src/pages/NotFound.jsx`. Links to the dashboard. |
| **D-A8** | Titles and link preview | Exist: `usePageTitle`, and the description and image in `index.html`. |
| **D-A9** | Navbar and home page | The home page reads the tool list |

**Measures**

| ID | Component | Target | How to check |
| --- | --- | --- | --- |
| **D-M1** | Adding a tool | 1 new folder and 1 changed file, `registry.js`. The tool then appears on the dashboard, home page, and in search. | Add a test tool, then remove it |
| **D-M2** | Old projects | 100% of projects saved before the change open and appear under FlowGen | Automatic test with projects in the old form |
| **D-M3** | Old links | `/flowgen`, `/flowgen/new`, `/flowgen/:id`, `/setup`, `/editor`, and `/docs` all still work | Open each one |
| **D-M4** | Speed | Recent projects appear within 0.5 seconds with 100 saved projects, and nothing jumps when they do | Timed run |
| **D-M5** | Clicks | 1 click from the dashboard to any live tool or recent project | By hand |
| **D-M6** | Search | Updates within 100 ms, and finds the right tool for 10 of 10 everyday words | Automatic test with a word list |
| **D-M7** | Honest claims | 0 features on the home page or dashboard that do not exist, unless marked **Coming soon** | Read each claim against the app |
| **D-M8** | Titles | Every page has a different title, and a link to the site shows a description and image | Open each page, and share one link |

### FlowCode specification

[FlowCode](#flowcode) lists the features and settings.

**Artifacts**

| ID | Artifact | What it is exactly |
| --- | --- | --- |
| **C-A1** | Code file | One PNG, SVG, or PDF. The PNG has exactly the chosen width. The SVG and PDF contain shapes, so they stay sharp at any size; only a logo may be an image. |
| **C-A2** | Batch file | A ZIP with one file per row, or one PDF with one code per page. At most 500 rows. |
| **C-A3** | Saved design | A project with the content of a single code, every setting, the logo, and the column choices. No CSV rows. |
| **C-A4** | Design list | `/flowcode`: open, rename, duplicate, and delete designs |
| **C-A5** | Design page | `/flowcode/:id`: content, settings, live preview, and export, with a switch between **One code** and **From a CSV** |
| **C-A6** | QR engine | `src/shared/qr`: text and settings in, drawing out. Shared, so that FlowGen can use it for F7. |
| **C-A7** | Content builder | Turns the link, Wi-Fi, and business card forms into the text that phones understand |
| **C-A8** | Scan check | Rules that return a list of warnings for a design |
| **C-A9** | Scan test | An automatic test that draws codes and reads them back with a separate QR reader |

**Measures**

| ID | Component | Target | How to check |
| --- | --- | --- | --- |
| **C-M1** | Correct content | 500 of 500 codes read back as exactly the text in their row, including other scripts and emoji | C-A9 |
| **C-M2** | Real scanning | Every sample design without a warning scans within 3 seconds at 3 cm wide, on screen and on paper | 20 designs with one iPhone and one Android phone |
| **C-M3** | Scan check | Warns when contrast is below 4.5, the code is lighter than its background, the margin is under 4 squares, or the logo covers over 15% of the code | One test per rule |
| **C-M4** | Content length | Content that does not fit is refused with the current and longest length. The longest possible is 2,953 bytes, or 1,273 at the highest error correction. | Tests at the limit and one byte over |
| **C-M5** | Live preview | Updates within 100 ms of a change | Browser performance recording |
| **C-M6** | Batch speed | 500 PNG files at 1,000 px in 30 seconds or less | Timed export |
| **C-M7** | Repeat editing | After 10 rounds of close, reopen, change, and export, every setting is kept, and an unchanged design exports the same image | Automatic test, then once by hand |

### FlowPDF specification

Puts several PDF pages on one sheet for printing, and merges, splits, and reorders pages. Print sheets are built first, because printing is important. FlowPDF does not change text that is already in a PDF, fill in forms, or read scans.

**Artifacts**

| ID | Artifact | What it is exactly |
| --- | --- | --- |
| **P-A1** | Merged PDF | One PDF with the chosen pages of one or more files, in the chosen order. Pages are copied, not turned into pictures. |
| **P-A2** | Split files | A ZIP of PDFs: one per page, one per range such as `1-3, 4-6`, or one for every so many pages. A single file is not zipped. |
| **P-A3** | Print sheet | One PDF with 2, 4, 6, or 9 pages per sheet, on A4 or Letter, upright or sideways, with adjustable margins and gaps and optional cut lines |
| **P-A4** | Work page | `/flowpdf`: add files, see every page as a small picture, then move, turn, or remove pages, and export |
| **P-A5** | Page engine | `@cantoo/pdf-lib` writes P-A1 to P-A3 in a background worker, so that an export can be cancelled. For print sheets, only its lower-level parts are used. `pdfjs-dist` draws the page pictures and recognises locked and damaged files. Both load only when used. |
| **P-A6** | Sheet planner | Works out the position and size of each page on a sheet, including turned and cropped pages |
| **P-A7** | Photo pages | JPG, PNG, and WebP photos as pages, on A4 or in the shape of the photo, upright and without location details |
| **P-A8** | Watermark | Text or an image on every page of any export, with position, size, angle, and strength. The preview shows it. |
| **P-A9** | Passwords | Unlocks a PDF with its password, which is used once and never saved. Locks any exported PDF with a new password (AES-256). |
| **P-A10** | Page images | Every page as a PNG or JPG at 96, 150, or 300 pixels per inch, in a ZIP if there are several |
| **P-A11** | Smaller files | Photos and scans at one of three levels, with the text unchanged. Shows the size before and after. |
| **P-A12** | Markdown | The text of each file as Markdown, with headings, lists, simple tables, and the reading order of columns. To save or to copy. Pages without text are marked. |
| **P-A13** | Page editor | Text, images, and a drawn or photographed signature on any page, to move, resize, turn, duplicate, and remove. They are part of every export except Markdown. Text that is already in the PDF does not change. |

Files and page order are not saved. The page warns before the tab is closed with unfinished work, and keeps the work while someone visits another page of FlowMint.

**Measures**

| ID | Component | Target | How to check |
| --- | --- | --- | --- |
| **P-M1** | Page accuracy | 100% of pages present, in the chosen order and direction | Test that reads the result again |
| **P-M2** | Page size | Merged and split pages differ from the original by 0.5 pt or less | Same test |
| **P-M3** | Text kept | The text of each merged or split page is the same as before | Compare the extracted text |
| **P-M4** | Print sheet | Positions within 0.5 mm of the plan, no page cut off or stretched | Test of P-A6, then one printed sheet and a ruler |
| **P-M5** | Limits | 50 files, 500 pages, and 200 MB in total. More is refused with a message. | Test at and above each limit |
| **P-M6** | Speed | First page pictures within 2 seconds, and a merge of 500 pages in 15 seconds or less | Timed run |
| **P-M7** | File size | A merged file is at most 10% larger than its source files together | Compare sizes |
| **P-M8** | Problem files | Locked files ask for their password, damaged files are named in a message, and the other files stay usable | Files from A5 |
| **P-M9** | Watermark | Within 1 pt of the preview, for every direction and cropped pages | Test that reads the result again |
| **P-M10** | Passwords | An unlocked copy contains nothing of the lock. A locked export opens only with the new password. 0 passwords in browser storage. | Tests, then a look at the storage |
| **P-M11** | Page images | Exactly the size shown, and the same direction and watermark as the preview. 500 pages at 150 pixels per inch in 60 seconds or less. | Test of the size, then compare and time an export |
| **P-M12** | Smaller files | Never larger than the original without other changes, the same text, and the same colours and direction of photos | Tests, then compare the drawn pages |
| **P-M13** | Markdown | All words of the page in reading order, for one and two columns. 500 pages in 60 seconds or less. | Tests with known layouts, then a timed run |
| **P-M14** | Added items | Within 1 pt of the editor, for every direction, cropped pages, and print sheets | Tests that read the result again, then compare the drawn pages |

**Why `@cantoo/pdf-lib`:** it keeps selectable text on print sheets, and one library covers every export. In a test with 500 small generated pages, its merged file was 3% larger than the sources. With `extractPages` from `pdfjs-dist` it was twice as large, and that function cannot make print sheets. The original `pdf-lib` is no longer updated, and could not open files that restrict editing. Only generated PDFs have been tested so far.

**Handled on print sheets:** the library's own function for placing pages ignores their direction and cropping, drops filled-in form fields, fails on blank pages, and stores every page twice. FlowPDF places pages itself for these reasons.

**Order**

1. **Print sheets**, with the work page: adding files, and moving, turning, and removing pages. Built on 24 December 2026. Its description names only what works.
2. **Merging and splitting**, on the same page. Built on 24 December 2026.
3. **Photos, watermarks, and passwords.** Built on 24 December 2026.
4. **Page images.** Built on 24 December 2026.
5. **Smaller files.** Built on 24 December 2026.
6. **PDF to Markdown.** Built on 24 December 2026. Reading scans is not part of it.
7. **Edit PDF.** Text, images, and signatures. Built on 24 December 2026. Highlights, shapes, and covering up text are not part of it yet.

**Changed by merging and splitting:** form fields become part of the page, and bookmarks, attachments, and valid signatures are lost. Pages that are not in a file are never hidden in it.

**Measured**, on 24 December 2026 with a generated file of 500 pages in a Chromium browser: first page picture after 1.3 seconds, 250 sheets written in 0.4 seconds, 500 pages merged in 0.2 seconds with a file 0.4% larger, 500 split files in 0.4 seconds, and 500 JPG images at 150 pixels per inch in 6.7 seconds. Still to do for P-M4 and M8: a printed sheet and a ruler, Firefox, Safari, and a real phone.

### FlowImage specification

Resizes, compresses, converts, crops, renames, and watermarks many images at once, and turns a logo into an icon set. Built on 24 December 2026. The first version does not retouch single photos, remove backgrounds, or read HEIC files.

**Two ways of working**

- **Many images:** every setting can be combined in one export. The order is always the same: turn and crop, resize, watermark, convert and compress, then rename.
- **Icon set:** a separate task, because it turns one logo into many files.

**Artifacts**

| ID | Artifact | What it is exactly |
| --- | --- | --- |
| **I-A1** | Finished images | JPG, PNG, or WebP files in a ZIP, or one plain file when there is only one image |
| **I-A2** | Result list | Each image with its old and new size in pixels and in kB, and any image that failed, with the reason |
| **I-A3** | Work page | `/flowimage`: choose a task, add images, change the settings, compare one image before and after, and export |
| **I-A4** | Resizer | Fits within a width and height, fills an exact size by cropping, or scales by a percentage. Has presets for common sizes. Never enlarges unless asked. |
| **I-A5** | Converter | Changes the format in the background. Asks for a background colour when a transparent image becomes a JPG. |
| **I-A6** | Renamer | A pattern with the original name, a number, and the date, such as `event-001`. Names stay unique. |
| **I-A7** | Compressor | A quality, or a largest file size such as 200 kB, for JPG and WebP. Lowers the quality first, and the width and height only if allowed. |
| **I-A8** | Cropper | One shape for all images, such as 1:1, 4:5, or 16:9. The position and direction can be changed for single images. |
| **I-A9** | Watermark | Text or an image on every image, with position, size, angle, and strength. Uses the FlowPDF watermark code, moved to `src/shared`. |
| **I-A10** | Icon set | One ZIP made from a PNG, JPG, WebP, or SVG logo, with the files below |
| **I-A11** | Icon preview | The icons at real size in a browser tab and on a phone screen. Warns when the logo is smaller than 512 px or not square. |

**Files in an icon set**

| File | Used for |
| --- | --- |
| `favicon.ico` | Browser tabs, at 16, 32, and 48 px |
| `apple-touch-icon.png` | iPhone home screen, at 180 px |
| `icon-192.png`, `icon-512.png` | Android and installed web apps |
| `icon-maskable-512.png` | Android icons that are cut to a circle or another shape |
| `site.webmanifest` | The app name and the list of icons |
| `icons.html` | The tags to paste into a website |

The padding, the background colour or transparency, and square or rounded corners can be chosen. The Apple and maskable icons always have a solid background and square corners, because phones cut the shape themselves. A logo that is not square gets padding. SVG files are accepted only here.

Images are not saved. The chosen settings are remembered for next time.

**Measures**

| ID | Component | Target | How to check |
| --- | --- | --- | --- |
| **I-M1** | Exact size | 100% of images have exactly the planned width and height | Test that reads the results again |
| **I-M2** | Shape | Images are never stretched: the rounding error is 1 px or less | Same test |
| **I-M3** | Direction | Phone photos stay upright in all 8 stored orientations | 8 test photos |
| **I-M4** | Hidden details | 0 images still contain the location or camera details | Read the details of the results |
| **I-M5** | Names | 0 repeated or lost files | Test with 200 images that have the same name |
| **I-M6** | Limits | 200 images, 25 MB each, and 2 GB of results. More is refused with a message. | Test at and above each limit |
| **I-M7** | Speed | 100 photos of 12 megapixels resized to 1,600 px in 60 seconds or less, while the page still responds | Timed run |
| **I-M8** | Format support | WebP is offered only when the browser can create it | Test in Safari |
| **I-M9** | Largest file size | 0 files above the chosen size without a message in the result list | Test with photos, and with a size that cannot be reached |
| **I-M10** | Crop and watermark | Within 1 px of the preview, for every direction | Test that reads the results again |
| **I-M11** | Icon files | Every file has the exact size in its name or in the table above, and the ICO holds all 3 sizes | Test that reads the ZIP again |
| **I-M12** | Icon use | The tab icon shows in Chrome, Edge, Firefox, and Safari, and the home screen icon on one iPhone and one Android phone. The logo stays whole when a maskable icon is cut to a circle. | Test page with the set, by hand |

**Order**

1. **Base:** the work page, adding images, resizing, converting, and the ZIP. The photo and watermark code moved from FlowPDF to `src/shared`.
2. **Compressing and renaming**, with the result list.
3. **Cropping, turning, and watermarks.**
4. **Icon set.**
5. **Finish:** guides, a screenshot, and tests with 200 images and in other browsers.

All five steps were built on 24 December 2026, except for the tests below.

**Measured**, on 24 December 2026 in a Chromium browser with 100 generated photos of 12 megapixels and 6 MB each: resized to 1,600 px in 12 seconds, with the page never blocked for more than 0.1 seconds. All 8 stored orientations came out upright, and no result held the hidden details of the original. Still to do: Firefox, Safari, a real phone, real photos, and the icon set on a real website and home screen (**I-M8**, **I-M12**, and **M8**).

**Possible later**, not agreed: photo sheets for printing, collages, borders and rounded corners, brightness and contrast, blurring an area, names from a CSV, and SVG to PNG.

### FlowSheet specification

Cleans a CSV before it is used in FlowGen or FlowCode. It is not a spreadsheet: no formulas, charts, or Excel files.

**Artifacts**

| ID | Artifact | What it is exactly |
| --- | --- | --- |
| **S-A1** | Clean CSV | A UTF-8 file with commas that opens correctly in Excel, Google Sheets, FlowGen, and FlowCode. Named after the original with `-clean` added. |
| **S-A2** | Change summary | Shown before the download: rows read, changed, removed, and still with problems |
| **S-A3** | Work page | `/flowsheet`: the table, a list of problems found, the fixes, and the download |
| **S-A4** | Problem finder | Finds repeated rows, repeated values in a chosen column, empty cells, extra spaces, invalid email addresses, and names in all capitals or all small letters |
| **S-A5** | Fixes | One function per fix: remove repeats, change capitals, trim spaces, fill or remove empty cells, and rename, reorder, or remove columns |
| **S-A6** | CSV writer | `src/shared/csv`: rows in, CSV out. Only the reader exists today. |

Rows are not saved, because they often hold personal details. The page warns before it is closed with changes that were not downloaded.

**Measures**

| ID | Component | Target | How to check |
| --- | --- | --- | --- |
| **S-M1** | Nothing lost | A file opened and saved without fixes has the same rows, columns, and values, apart from spaces at the ends of cells, which the reader removes | Automatic test with commas, quotation marks, line breaks, and other scripts |
| **S-M2** | Problem finder | Finds every problem planted in the test file, with 0 false repeats | A test file with a known number of each problem |
| **S-M3** | Name capitals | At least 95% of 200 sample names correct, including `McDonald`, `O'Brien`, and `de Souza`. Every change can be seen before it is applied. | A list of names with the expected results |
| **S-M4** | Undo | Each of the last 50 fixes can be undone, back to exactly the same data | Automatic test |
| **S-M5** | Summary | The counts in S-A2 match the file exactly | Automatic test |
| **S-M6** | Limits | 10,000 rows and 50 columns. A larger file is refused with a message. | Test at and above the limit |
| **S-M7** | Speed | The largest file opens within 2 seconds, each fix takes 1 second or less, and scrolling stays smooth | Timed run |

### When a module is finished

A module ships when every artifact exists, M1 to M8 and its own measures pass, and any that does not is listed under [Known problems](#known-problems) with a reason.

## Proposed for FlowGen

These FlowGen features are not agreed yet. Size is a rough guide: S is one small pull request, M is one normal pull request, and L is several.

| ID | Feature | Why | Size |
| --- | --- | --- | --- |
| **F1** | **Try a sample.** One click opens a project with a template, fields, and data. | A first result without preparing any files | S |
| **F3** | **Project files.** Save a project to a file and open it elsewhere. | The only backup, since clearing browser data deletes projects | M |
| **F4** | **Mixed text.** A field such as `Awarded to {{Name}} on {{Date}}`. | One field instead of several that must line up | M |
| **F5** | **Filename patterns**, such as `{{ID}}_{{Name}}`. | Files that sort and match other records | S |
| **F6** | **Choose rows.** Export one row, a range, or only the rows not yet done. | Test first, and replace one wrong certificate | S |
| **F7** | **QR code field.** | Tickets, ID cards, and links. Shares its engine with FlowCode | M |
| **F8** | **Image field**, matched by filename. | Photos on ID cards | L |
| **F9** | **Text over several lines.** | Letters and long course names | M |
| **F10** | **More than 500 rows**, delivered in parts. | Larger events, without running out of memory | M |
| **F11** | **Sharper PDFs.** Keep the original PDF page and add real text on top. | Smaller files with crisp, selectable text. **First priority here**, because printing is important. | L |

F2 (Excel files) was dropped, and its number is not reused.

## Order of work

1. **Fixes B1 to B14.** Done.
2. **Tools dashboard** and a new home page. Done.
3. **FlowCode**. Done, except for the test with real phones. Its engine is shared, so F7 can use it.
4. **FlowPDF**. Done, except for the tests with real files, a printed sheet, other browsers, and a phone. If F11 is agreed, build it after this, since it can use the same PDF library.
5. **FlowImage**. Done, except for the tests with real photos, other browsers, a phone, and icons on a real website.
6. **FlowSheet**. Next.

The proposed FlowGen features can go between any of these steps. After F11, the best ones to start with are F1, F3, and F6: a faster start, a backup, and a test export.

## Quality requirements

| Area | Requirement |
| --- | --- |
| **Privacy** | Templates, data, and results are never uploaded, except files that the user emails with Gmail. A new outside service needs to be listed in the user guide. |
| **Accuracy** | The preview and the export use the same drawing code. |
| **Safety** | Saved projects still open after an update. Anything deleted for good asks first. |
| **Speed** | The page responds while exporting. Large libraries load only when needed. |
| **Access** | All actions work with a keyboard, and essential text has a contrast of at least 4.5. |
| **Devices** | The full flow works at 360 px wide and up. |
| **Browsers** | Current Chrome, Edge, Firefox, and Safari. Edge and Firefox are tested, and Safari only through its engine, WebKit. Real phones have not been tested yet. |

These are targets. [Known problems](#known-problems) lists where they are not met.

## Measuring success

The hosted version counts page views and nothing else, and no targets have been set. Without new tracking, these are possible:

| Question | How to tell |
| --- | --- |
| Do visitors start? | Visits to `/flowgen/new` compared with `/` |
| Do they reach the editor? | Visits to an editor page compared with `/flowgen/new` |
| Is it easy the first time? | Watch five new users make a batch without help |

Finished exports are not counted, not even anonymously. Privacy comes first, so no tracking is added beyond page views.

## Decisions

Answered on 23 December 2026.

| Question | Decision |
| --- | --- |
| Who is it for? | Anyone who needs the tools, mainly students and event organisers |
| Is printing important? | Yes. FlowPDF starts with print sheets, and F11 comes first among the proposed FlowGen features. |
| Count finished exports? | No. Privacy comes first. |
| Keep the upload animation? | No. It delays people and shows checks that never happen. See B12. |
| Support non-Latin scripts? | Only in filenames, which already works |
| Should print sheets keep selectable text? | Yes, with `@cantoo/pdf-lib`. Decided on 24 December 2026. |
| Send email? | Yes, as a tool of its own, FlowMail, that FlowGen can hand its files to. It uses the user's own Gmail, which needs no server. Decided on 27 December 2026. |
| What comes after FlowPDF? | FlowImage, before FlowSheet, with icon sets in its first version. Decided on 24 December 2026. |

## Open questions

1. Are the limits and targets in the [module specifications](#module-specifications) right?
