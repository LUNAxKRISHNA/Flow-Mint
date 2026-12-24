# User guide

How to make a batch of documents with FlowGen, from template to ZIP.

- [Before you start](#before-you-start)
- [1. Load a template](#1-load-a-template)
- [2. Add and style fields](#2-add-and-style-fields)
- [3. Add your data](#3-add-your-data)
- [4. Generate the documents](#4-generate-the-documents)
- [Your projects](#your-projects)
- [Privacy](#privacy)
- [Troubleshooting](#troubleshooting)

## Before you start

You need two files:

| File | Requirements |
| --- | --- |
| Template | An image (PNG, JPG, or WebP) or a PDF. Only the first page of a PDF is used. Leave blank space where the text will go. |
| Data | A `.csv` file with column names in the first row, and up to 500 rows below it. |

To practise first, use the [sample template](../examples/certificate-template.png) and [sample data](../examples/certificate-data.csv).

Your work is saved as you go, so you can close the browser and [come back to it](#your-projects) later.

## 1. Load a template

Click **Tools** in the navigation bar, then **New project** on the FlowGen card. Drop your template on the upload area or click to browse. The editor opens as soon as the file is ready.

![Upload page for a template](images/upload.webp)

Templates wider than 900 px are scaled down to 900 px in the editor. Exports are twice the editor size, so they are at most 1800 px wide. PDFs made from a PDF template keep its page size. For the sharpest result, use a template at least 1800 px wide.

## 2. Add and style fields

A field marks where text from your data will appear. It is shown as `{{Field name}}`.

![Editor with four fields placed on a certificate](images/editor.png)

| To do this | Do this |
| --- | --- |
| Add a field | Click the **T** button in the toolbar |
| Move it | Drag it, or use the arrow keys. Hold Shift for steps of 10 px |
| Centre it | Drag it near the middle until a green line appears. Hold Alt to move freely |
| Copy it | Select it, then click **Duplicate** |
| Resize it | Select it, then drag a corner. It stops at the edge of the template |
| Rename it | Double-click it, press Enter while it is selected, or edit **Field Name** in the inspector. Enter confirms, Esc cancels |
| Style it | Select it, then use the inspector |
| Delete it | Select it, then click **Remove** |
| Undo or redo | Use the curved arrows in the toolbar |
| Zoom | Use the magnifier buttons, and the frame button to fit the width again |

Keyboard shortcuts (use Cmd instead of Ctrl on a Mac):

| Keys | Action |
| --- | --- |
| Tab | Go to the next field, and select it |
| Enter | Rename the selected field |
| Ctrl+Z, Ctrl+Y | Undo, redo |
| Ctrl+D | Duplicate the selected field |
| Ctrl+S | Save now |
| Delete | Remove the selected field |
| Esc | Deselect |

Undo covers fields only, not column mapping. It starts fresh each time you open a project.

Some tips:

- **Match field names to your column names.** They will then be mapped automatically.
- **Long values shrink to fit.** Text stays on one line, and gets smaller if it is wider than the box. Turn off **Shrink text to fit** in the inspector to keep one size and cut it off instead. Fields made before this option existed have it turned off.
- **Text is centred vertically** within its box.
- **The green boxes and names are only for editing.** Exports use the colour set in the inspector.

On a phone, the toolbar sits at the bottom, and the inspector slides up when you select a field.

## 3. Add your data

Click the database button in the toolbar, then drop your CSV file on the box or click to browse.

```csv
Name,Course,Date,Certificate ID
Aarav Mehta,Introduction to Web Design,12 Jan 2026,FM-1001
Sofia Rossi,Data Analysis Foundations,12 Jan 2026,FM-1002
```

If a value contains a comma, it needs quotation marks around it: `"Rossi, Sofia"`. Excel and Google Sheets add them for you. Files separated by semicolons or tabs also work.

The **Columns** tab then shows which column fills each field:

![Window for choosing the column of each field](images/csv-mapping.png)

- **Columns for your fields.** Similar names are matched automatically, ignoring case, spaces, and punctuation. Check the sample value under each one and change it if it is wrong. You will also see how many rows are empty in that column.
- **Warnings.** A yellow box lists anything unusual, such as columns with no name.
- **Name files by.** The column used to name the files. It is the first column unless you change it.

Click **Done** when you are done. Automatic mapping runs only when you upload a file, so if you add a field later, reopen this dialog and map it yourself.

### Preview your data

Click **Preview data** below the template to see a real row in place of the field names, and use the arrows to go through the rows. The preview matches the exported files, so check your longest values here.

![Editor showing the third row of the CSV on the certificate](images/data-preview.webp)

## 4. Generate the documents

Choose a format next to the **Generate** button, then click **Generate**. If you have not added a CSV yet, the upload window opens first. If a field has no column, or there are no fields, FlowMint asks before it continues.

![Window listing a field that has no column](images/export-check.webp)

The file downloads when the batch is finished. **Cancel** stops it, and nothing is downloaded.

![Generation complete](images/generation-complete.png)

| Format | What you get |
| --- | --- |
| PDF files | A ZIP with one PDF per row. Each holds a high-quality JPEG image, so text cannot be selected. |
| PNG images | A ZIP with one lossless image per row, twice the editor size. |
| Single PDF | One PDF with a page per row, in CSV order. Handy for printing. |

PNG files are much larger than PDF when the template has photos or textures. An export can be up to 2 GB in total.

In filenames, everything except letters, digits, `-`, and `_` becomes `_`, so `Zoë Laurent` is saved as `Zoë_Laurent.pdf`. Letters of every script are kept. Names are limited to 64 characters. Repeated names are numbered: `Alice.pdf`, `Alice_2.pdf`.

## Your projects

Each template you upload becomes a project. The **Tools** page shows the six you edited last, and **FlowGen** there opens the full list. Use the menu on a project to rename, duplicate, or delete it.

![Project list with two projects](images/projects.webp)

The editor saves a moment after every change, and shows **Saving…** or **Saved** under the project name. **Save** does it immediately.

| Saved | Not saved |
| --- | --- |
| Template, fields, column mapping, filename column, PDF or PNG choice | The CSV file, because it often holds personal details |

After reopening a project, add the CSV file again. Your column choices are kept if the file has the same columns.

> [!IMPORTANT]
> Projects stay in the browser where you made them. They do not appear on other devices, and clearing the site data deletes them. Private windows forget them when closed, and Safari may remove them if you do not visit the site for a week.

## Privacy

Your template and CSV are read and processed in your browser, and FlowMint does not upload them. Projects are stored in your browser too, so anyone using the same browser profile can open them. The site does load fonts from Google Fonts, and the hosted version uses Vercel Web Analytics to count page visits.

## Troubleshooting

| Problem | Cause and fix |
| --- | --- |
| "This PDF is password-protected" or "damaged" | Save an unlocked copy, or export the page as a PNG, and try again. |
| "This is not a CSV file" | The filename must end in `.csv`. Save Excel files as CSV first. |
| "The limit is 500" | The file has more than 500 rows. Split it into smaller files. |
| "Over 2 GB together" | Usually PNGs of a photo template. Use PDF, or split the CSV into smaller files. |
| `{{Field name}}` appears in the output | That field has no column. Open the data dialog and map it. |
| "More values than there are columns" | Those rows contain commas without quotation marks. Add the marks, or save the file again from your spreadsheet app. |
| "Quotation marks … do not match" | A value starts with a quotation mark but has no closing one. Fix the row named in the message. |
| Accented letters look wrong | Save the CSV with UTF-8 encoding. |
| The PDF page is larger than the original | The project was made before page sizes were kept. Upload the PDF template again as a new project. |
| Text is cut off | Turn on **Shrink text to fit** for the field, widen it, or use a smaller font size. |
| Text is too small | The value is much longer than its box. Widen the box. |
| "Export failed" | Your work is still there, so close the window and try again. If it keeps failing, use a smaller template. |
| "Your changes are not being saved" | The message gives the reason, such as full or blocked storage. You can still export before you leave. |
| "Changed in another tab" | The project is open twice. Reload the page to continue from the latest version. |
| "Project not found" | It was deleted, or it was made in another browser. |
