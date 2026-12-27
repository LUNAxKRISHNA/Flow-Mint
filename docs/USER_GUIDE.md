# User guide

How to make a batch of documents with FlowGen, QR codes with [FlowCode](#qr-codes-with-flowcode), merged, split, and printed PDFs with [FlowPDF](#pdfs-with-flowpdf), many images at once with [FlowImage](#images-with-flowimage), and email for a whole list with [FlowMail](#email-with-flowmail).

- [Before you start](#before-you-start)
- [1. Load a template](#1-load-a-template)
- [2. Add and style fields](#2-add-and-style-fields)
- [3. Add your data](#3-add-your-data)
- [4. Generate the documents](#4-generate-the-documents)
- [QR codes with FlowCode](#qr-codes-with-flowcode)
- [PDFs with FlowPDF](#pdfs-with-flowpdf)
- [Images with FlowImage](#images-with-flowimage)
- [Email with FlowMail](#email-with-flowmail)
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

## QR codes with FlowCode

Click **Tools**, then **New QR code** on the FlowCode card, and choose what the code should hold. To make one code per row of a list, choose **Many from a CSV**.

![Designing a QR code with its own colours and a caption](images/flowcode.webp)

### Content

| Kind | What happens when it is scanned |
| --- | --- |
| Link or text | Opens the website, or shows the text. Start links with `https://` |
| Wi-Fi | Offers to join the network |
| Business card | Offers to save the person, with job title, company, phone, email, and website. Works without internet |

For a social profile, such as LinkedIn, use **Link or text**.

> [!IMPORTANT]
> The content is part of the picture. Once a code is printed, it cannot be changed to another link.

### Style

- **Colour.** Use a dark code on a light background. A transparent background needs a light surface behind it.
- **Shape.** Choose the look of the squares and the three large corners.
- **Logo.** It goes in the middle. Adding one sets the error correction to the highest level, because the logo hides part of the code.
- **Caption.** Text below the code, in a single colour, so emoji become silhouettes.
- **Width.** The size of a PNG in pixels. Below it you see how large it prints at full quality.
- **Error correction.** Higher levels still work when part of the code is damaged, but need more squares.

A yellow box below the preview says when a code may be hard to scan, and why. Always test a code with a phone before you print it.

### Many codes from a CSV

Switch to **From a CSV** and add your file, such as the [sample list](../examples/ticket-links.csv). Then choose the column with the content, and if you like, one for the captions and one for the filenames. Use the arrows below the preview to go through the rows.

Rows without content, and rows too long for a code, are listed and left out. The number on the **Export** button is how many you get.

### Export

| Format | Good for |
| --- | --- |
| PNG | Screens and documents |
| SVG | Design apps, at any size |
| PDF | Printing, at any size. With a CSV, also as a single PDF with one code per page |

## PDFs with FlowPDF

Click **Tools**, then **FlowPDF**. Choose what to do, and add PDFs or photos, such as the [sample handout](../examples/print-handout.pdf). You can change it at any time, under **What to do**.

| Choice | What you get |
| --- | --- |
| **Merge PDFs** | One PDF with all pages in your list. With a single file, use it to move, turn, or remove pages |
| **Split PDF** | Several PDFs, in a ZIP |
| **PDF to images** | Every page as a PNG or JPG, in a ZIP if there are several |
| **Compress PDF** | Your PDFs with smaller photos and scans |
| **Multiple pages per sheet** | One PDF with several pages on each sheet of paper, for handouts, cards, or saving paper |
| **Lock or unlock PDF** | Your PDFs with a new password, or without the old one |
| **Edit PDF** | Your PDFs with text, images, or a signature added |
| **PDF to Markdown** | The text of each PDF as an `.md` file |
| **Add watermark** | Your PDFs with text or a logo on every page |

With **Compress PDF** and the last four, every file you add stays its own file. Several come in a ZIP. You can also add a watermark or password while you merge, split, or put pages on a sheet.

You can add up to 50 files, with 500 pages and 200 MB in total. A photo counts as one page. A file that cannot be used is named in a yellow box, and the others are still added.

### Pages

| To do this | Do this |
| --- | --- |
| Move a page | Drag it with a mouse. Or select it, then use the arrows or type its new position |
| Turn or remove a page | Select it, then use the buttons at the bottom of the list |
| Turn or remove a whole file | Use the buttons next to its name |
| Undo or redo | Use the curved arrows at the top, or Ctrl+Z and Ctrl+Y |

With a page selected, the arrow keys move it, Delete removes it, and Esc deselects it.

### Photos

Add JPG, PNG, or WebP photos next to your PDFs. Each one becomes a page that you can move, turn, or remove. Under **Photos**, choose the page size:

- **A4.** The whole photo on an A4 page, upright or sideways to match it, with 5 mm left free for printers.
- **Shape of the photo.** A page without white edges.

Hidden details, such as the place a photo was taken, are removed. Photos are made smaller if a side is over 4000 px. HEIC photos from an iPhone open only in some browsers, so save them as JPG if you see a message.

### Locked PDFs

If a PDF needs a password, FlowPDF asks for it once and then works with an unlocked copy. The password is not saved, sent, or used again. The copy is gone when you close the tab.

**The PDF you export opens without the old password.** Set a new one under **Password** if it should stay locked. FlowPDF cannot open a file whose password you do not know.

Some PDFs open for everyone, but limit printing, changing, or copying. A message names them, because the PDF you export has no such limits.

### Split PDF

- **Each page.** One PDF for every page.
- **Ranges.** Type the pages of each file, such as `1-3, 4-6`. Every comma starts a new file, and `7-` means from page 7 to the end. Pages you do not name are left out.
- **Every few.** A new PDF after every so many pages.

The numbers are the ones in your page list, so they change when you move pages. The arrows below the preview go through the files.

![Splitting pages by ranges, with a preview of the first file](images/flowpdf-split.webp)

### What merging and splitting keep

Pages are copied, so text, pictures, size, and links to websites stay the same. A few things change:

- Filled-in form fields become part of the page and can no longer be edited.
- Links to another page work only if that page is in the same file.
- Bookmarks and attached files are not copied, and digital signatures are no longer valid.

### PDF to images

Every page in your list becomes one image, as you see it in the preview. Remove the pages you do not need first.

- **JPG** makes small files, good for photos and scans. **PNG** keeps every detail, good for text and drawings.
- **Sharpness.** **Screen** is 96 pixels per inch, **Sharp** 150, and **Print** 300. The size in pixels is shown below it.

Very large pages, such as posters, are limited to 16 million pixels. Text in an image cannot be selected, and an image cannot have a password.

### PDF to Markdown

Markdown is plain text with simple marks for headings, lists, and tables. Notes apps and AI tools read it well.

- **Copy the text of this file** copies the file in the preview, so you can paste it into a chat.
- **Leave out page numbers and repeated headers** keeps them from interrupting the text. A repeated header is named once at the top.
- **Mark where each page starts** adds a note such as `<!-- Page 3 -->`, so you can find the place in the PDF.

A PDF does not say what is a heading, a list, or a table. FlowPDF works it out from the size and place of the text. It also reads columns one after the other, and includes what was filled in to a form.

Some things are lost or can go wrong:

- **Scans and photos have no text.** These pages are marked in the file.
- **Tables** with merged or many-line cells can come out wrong. Check the numbers before you use them.
- **Pictures, formulas, bold text, and the addresses behind links** are left out.
- **Bullets that are drawn** instead of typed are missing, but their text is there.

### Compress PDF

Makes the photos and scans in a PDF smaller. Text and drawings stay sharp, and text can still be selected.

| Photo quality | Good for |
| --- | --- |
| **Sharp** | Printing |
| **Balanced** | Reading and sharing |
| **Smallest** | Sending when size matters most. Photos lose some detail. |

You see the size before and after once the export is done. If a PDF would hardly get smaller, you get it back unchanged. This is common when it has only text. Photos in print colours (CMYK) and black-and-white scans also stay as they are.

In a smaller copy, bookmarks are lost, and form fields can no longer be filled in. The smaller photos cannot be made sharp again, so keep the original.

### Edit PDF

![A signature and a line of text added to a page in Edit PDF](images/flowpdf-edit.webp)

Go to a page with the arrows below it, then click **Text**, **Image**, or **Signature**. It appears in the middle of the page.

| To | Do this |
| --- | --- |
| Move it | Drag it, or use the arrow keys. Shift makes bigger steps |
| Resize it | Drag a corner, or use the slider |
| Change a text | Double-click it, or use the box in the panel |
| Turn, duplicate, or remove it | Use the buttons in the panel. Ctrl+D and Delete work too |

For a signature, draw it, or choose a photo of one in dark ink on white paper. The paper is removed. You can use the same signature again until you close the tab. It is a picture, not a digital signature with a certificate, so ask first if someone needs that kind.

What you add is also in the other exports, except Markdown. Added text stays sharp and can be in any script, but it cannot be selected or searched.

You cannot change or remove text that is already in the PDF. Do not cover private details with an image, because the text below it stays in the file. In the edited copy, bookmarks are lost, and form fields can no longer be filled in.

### Watermark

Under **Watermark**, choose **Text** or **Image**, then set the position, size, angle, and strength. It goes on every page, and works with every choice under **What to do** except Markdown. Text can be in any script. A PNG image with a transparent background works best.

A watermark shows who a file belongs to, but someone with a PDF editor can still remove it.

### Password

Tick **Lock with a password** and type a new password twice. The exported PDF then opens only with that password. This is not available for images. If you export several PDFs, they all get the same one.

> [!WARNING]
> FlowMint does not save the password and cannot recover it. Keep a copy of the PDF without a password.

### Multiple pages per sheet

![Four pages of a handout on one sheet, with cut lines](images/flowpdf.webp)

- **Pages per sheet.** 2, 4, 6, or 9, from left to right and then down.
- **Direction.** **Best fit** chooses the one that shows your pages larger.
- **Margin and gap.** Many printers leave the outer 5 mm empty, so keep the margin at 5 mm or more.
- **Cut lines.** Dashed lines halfway between the pages.

Pages are never stretched or cut off. The thin outlines in the preview are not printed.

Text stays sharp and can be selected. Filled-in form fields and stamps are kept, but links and notes that are not meant for printing are not.

When you print it, choose **Actual size** or **100%**. Otherwise the printer may shrink the sheet.

> [!IMPORTANT]
> Your files and changes are not saved. They stay while you visit other pages of FlowMint, but are gone when you close or reload the tab.

## Images with FlowImage

Click **Tools**, then **FlowImage**. Choose where to start and add your images. On the next page you can combine all settings, except for the [icon set](#icon-set).

![Cropping four pictures to the same shape, with a frame around what stays](images/flowimage.webp)

You can add up to 200 images, with 25 MB each: JPG, PNG, WebP, AVIF, GIF, or BMP. Only the first picture of an animation is used. HEIC photos from an iPhone open only in some browsers, so save them as JPG if you see a message.

**After** shows the finished image with its size, made in the same way as the export. **Before** shows the original.

| To do this | Do this |
| --- | --- |
| Look at an image | Select it in the list, or use the arrows below the preview |
| Turn or remove an image | Select it, then use the buttons at the bottom of the list. Delete also removes it |
| Undo or redo | Use the curved arrows at the top, or Ctrl+Z and Ctrl+Y |

### Resize

- **Fit.** The whole image fits inside the size. Leave the width or height empty to use only the other.
- **Fill.** Every image gets exactly this size, and what does not fit is cut off.
- **Percent.** Every image changes by the same amount.

**Common sizes** has sizes for websites, screens, social media, and A4 prints. Images smaller than the size stay as they are, unless you tick **Enlarge images that are smaller**.

### Crop and turn

Choose one shape for all images. To choose what stays, click **Before** and drag the frame, or use the arrow keys, with Shift for larger steps. Every image has its own frame.

### Watermark

Works as in [FlowPDF](#watermark), and goes on every image.

### Convert

| Format | Good for |
| --- | --- |
| **Keep** | Leaves JPG, PNG, and WebP as they are. Other kinds become JPG or PNG |
| **JPG** | Photos. Opens everywhere |
| **PNG** | Logos, screenshots, and see-through images. Photos get large |
| **WebP** | Websites. Smaller than JPG. Safari can open WebP files but not make them, so it is not offered there |

A JPG cannot be see-through, so you choose a background colour for images that are.

### Compress

- **By quality.** 80% looks the same to most people.
- **By file size.** Each image gets the best quality below the size you type, such as 200 KB for an online form. If that is not enough, tick **Also make width and height smaller if needed**. The list shows which images are still too large.

PNG has no quality to lower, so photos get much smaller as JPG or WebP.

### Rename

Type a name, and add the original name, a number, or today's date with the buttons. `trip-{number}` gives `trip-001.jpg`, `trip-002.jpg`, and so on. Names that would repeat get a number at the end.

### Icon set

Turns one logo into the icons of a website or app. Best is an SVG, or a square image of 512 px or more.

| File | Used for |
| --- | --- |
| `favicon.ico` | Browser tabs, at 16, 32, and 48 px |
| `apple-touch-icon.png` | iPhone home screen |
| `icon-192.png`, `icon-512.png` | Android and installed web apps |
| `icon-maskable-512.png` | Android icons that are cut to a circle or another shape |
| `site.webmanifest` | The name of the app and the list of icons |
| `icons.html` | The lines to add to your website |

Put the files in the main folder of your website, and the lines from `icons.html` inside `<head>`. Home screen icons always have the background colour, because phones do not show see-through icons well.

> [!IMPORTANT]
> Your images are not saved, and are gone when you close or reload the tab. The settings are remembered in this browser, including the text of a watermark.

Hidden details, such as the place a photo was taken and the camera, are removed from every image.

## Email with FlowMail

FlowMail sends everyone on a list their own email, from your Gmail account. It first shows the current limits. Click **OK** to continue.

**From FlowGen:** add your fields and CSV, then click **Email**. The files are made, and FlowMail opens with your list and the file of each person. Write the message and go to step 4.

**On its own:** click **Tools**, then **New mailing** on the FlowMail card.

1. Add a CSV with a column for the email addresses.
2. Write the subject and message. Click a column, such as `{{Name}}`, to add its value for each person. The buttons above the message change the font, size, and colour, and add bold, underline, lists, and links.
3. Choose what to attach: one file for each person, the same files for everyone, or none. For one each, add all files or their ZIP, and choose the column that the files are named after.
4. Look through a few emails with the arrows, then send a test to yourself. Google asks you to choose an account and allow sending. FlowMint cannot read your mail.
5. Click **Send**. Stay on the page until it is done.

| Good to know | |
| --- | --- |
| **Limits** | 400 emails at a time, and 15 MB of files for each. Gmail allows about 500 emails a day, so send the rest of a long list after 24 hours. |
| **Work or school accounts** | Google allows up to 2,000 emails a day, or 500 during a trial. Your organisation can set its own rules for email. If Google says that the app is blocked, ask your admin to allow FlowMint. |
| **Continue later** | FlowMail remembers who got an email, but not your list and files. Add them again, or click **Email** in FlowGen again. |
| **May have been sent** | The connection was lost at that moment. Look in the Sent folder of your Gmail before you send it again. |
| **Wrong addresses** | Gmail tells you about these in your inbox, often a few minutes later. FlowMail cannot see them. |

Only email people who expect to hear from you, or Gmail may block your account.

## Your projects

Each template you upload becomes a project, and so does each QR code design. The **Tools** page shows the six you edited last, and **FlowGen** there opens the full list. Use the menu on a project to rename, duplicate, or delete it.

![Project list with two projects](images/projects.webp)

The editor saves a moment after every change, and shows **Saving…** or **Saved** under the project name. **Save** does it immediately.

| Saved | Not saved |
| --- | --- |
| Template, fields, column mapping, filename column, PDF or PNG choice | The CSV file, because it often holds personal details |
| QR code design, logo, and the content of a single code, including a Wi-Fi password | Everything in FlowPDF, and the images in FlowImage |

After reopening a project, add the CSV file again. Your column choices are kept if the file has the same columns.

> [!IMPORTANT]
> Projects stay in the browser where you made them. They do not appear on other devices, and clearing the site data deletes them. Private windows forget them when closed, and Safari may remove them if you do not visit the site for a week.

## Privacy

Your templates, CSV files, PDFs, and images are read and processed in your browser, and FlowMint does not upload them. The exception is FlowMail: emails and their files go through Google, from your own Gmail account, when you send them. Projects are stored in your browser too, so anyone using the same browser profile can open them. The site does load fonts from Google Fonts, FlowMail loads the Google sign-in when you open a mailing, and the hosted version uses Vercel Web Analytics to count page visits. The [privacy policy](https://k-flowmint.vercel.app/privacy) has the details, and is linked at the bottom of the main pages.

## Troubleshooting

| Problem | Cause and fix |
| --- | --- |
| "That password does not open this file" | Check capitals and the keyboard language. FlowPDF cannot open a file without its password. |
| "This PDF is password-protected" or "damaged" in FlowGen | Save an unlocked copy, or export the page as a PNG, and try again. |
| "Form fields that cannot be copied" or "Page … could not be copied" | Open the PDF, print it to a new PDF, and add that one instead. |
| Printed sheets are smaller than expected | Choose **Actual size** or **100%** in the print window. |
| "Still too large" next to an image | Tick **Also make width and height smaller if needed**, or convert a PNG to JPG or WebP. |
| "Could not be made" next to an image | It is too large for this browser. Choose a smaller size, or use a computer instead of a phone. |
| "This is not a CSV file" | The filename must end in `.csv`. Save Excel files as CSV first. |
| "The limit is 500" | The file has more than 500 rows. Split it into smaller files. |
| "Over 2 GB together" | Usually PNGs of a photo template. Use PDF, or split the CSV into smaller files. |
| "Too long for a QR code" | Shorten the content, or choose a lower error correction. |
| A phone does not read the code | Follow the yellow messages below the preview, print it larger, and keep the margin around it empty. |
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
