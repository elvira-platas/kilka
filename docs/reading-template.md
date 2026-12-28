# Reading pages and Kilka Reader

Reading documents are ordinary WordPress Pages using the **Reading** template.
Their text stays in core blocks. The optional Kilka Reader 0.3.0 plugin adds
reading controls, a cover page and document import.

## Theme alone and plugin mode

| | Kilka theme alone | With Kilka Reader |
|---|---|---|
| Site header and footer | Shared site frame | Omitted from the reading view |
| Layout | Continuous document | Pages by default when supported; scrolling available |
| Colors | Site color scheme | Independent reader palettes |
| Exit | Site navigation | Related publication or home page |
| Reading controls | None | Text size, alignment, contents and supported fullscreen |

Reader also provides a standalone fallback template for other themes. It uses
the existing `page-templates/reading.php` template key. Activation does not
rewrite content or URLs. Deactivation preserves content and metadata; Kilka
returns to its continuous Reading template.

## Create or edit a document

1. Install and activate `kilka-reader.zip` if its controls are needed.
2. Open **Reader → New document**. Choose **Paste text** for a new draft or
   **Upload file — DOCX or TXT** to import a document.
3. Use **Edit story text** to edit the page in WordPress. Existing pages can
   also use the Reading template without importing.
4. Save the page, then follow **Reader settings** in the editor sidebar to set
   the related publication and optional **Text language**. On an ordinary
   page the link opens the list of reading documents.
5. Under **Cover page**, enable **Show cover page** if desired. Preview and publish.

The **Reading document** pattern provides byline, text and note groups. It is
optional. Remove placeholders before publication. Use H2 for chapters and H3
for subsections. Non-empty headings at these levels form the reader's Contents.
Reader preserves their capitalization and scales them with the text, using
120% of the text size for H2 and 110% for H3. Enter the author's name in the
document if you want to display it.

Related-publication links accept public, non-password-protected blog entries.
Invalid, private, draft or deleted targets are not exposed; Close reader falls
back to the home page. It does not close the browser tab or use browser history.

When [Archive](../plugins/kilka-archive/readme.txt) supplies the return link,
closing a story takes the reader back to the editions heading on the archive
index, the [full editions list](site-style-guide.md#переходы-в-архиве) or
the collection's contents, depending on the entry point.
See [reader typography, controls and palettes](site-style-guide.md#читалка)
in the site style guide (Russian).

## Controls

- Text size: 80–160% in steps of 10%, with reset.
- Reader opens Russian prose justified and other languages left aligned.
  **Text language** takes precedence over the site language. Regional tags
  such as `ru-RU` count as Russian. The settings form also accepts `ru_RU`
  and saves it as `ru-RU`. Clear the field to use the site language.
  An invalid format triggers a warning and leaves the previous language
  in place. Readers can switch alignment either way.
- Palettes: Light (default), Cream, Neutral and Graphite. They are independent
  of the site's saved color preference.
- Contents and Reading settings use separate keyboard-accessible tabs when
  chapters exist. Documents without chapters open settings directly.
  Scrolling to the end highlights the last chapter. When several short
  chapters share the final screen, Contents keeps the one you selected
  even if you rotate the screen. Scrolling away clears that choice.
- Close reader and Reading settings remain available during ordinary reading.
  Escape closes settings and returns focus to its button.

Reader settings and reading position last only while the document is open.
Reloading starts at the first page with Light selected. Without JavaScript,
the complete document and exit remain available in scrolling mode.

Public controls include English, Russian and German. They use the document's
Text language when supported, then the supported site language, then English.
Admin labels follow the WordPress admin locale. Translation files are local.

## Justification and word breaks

With justification enabled, Reader suggests line breaks in Russian words
of at least six letters, leaving at least three letters on each side.
The browser chooses which breaks to use and leaves the last line aligned
left. Very narrow screens and large type can still produce wide spaces.
For other languages, automatic hyphenation depends on the browser.

The Russian rules run in the existing Reader script. They apply to prose
in paragraphs and lists and skip passages marked with another language,
headings, the cover, bylines, captions, notes, links and code. The WordPress
Footnotes block keeps its own alignment and word breaks. Author-supplied
hyphens, soft hyphens and line breaks stay in place. Choosing left alignment
removes the suggested breaks. Reader also removes its own breaks for printing
and while the browser copies a selection, even if it includes the title or
cover. Select All leaves the page counter and part links out of the copy.
The browser handles formatting such as italics when copying to a rich text
editor. The WordPress editor and saved text are unchanged.

## Pagination and fullscreen

Pages use CSS columns on the original document. Scrolling is the fallback
without JavaScript, pagination support or enough viewport height. Switching
to scrolling and straight back returns to the same page. Scrolling or choosing
a chapter sets a new reading position. Changing size, alignment or orientation
keeps that passage in view even when the page number changes.
In scrolling mode, Reader remembers a character near the top of the screen.
When the width changes, Reader finds that character in the new layout, even
if the browser has already moved the scrollbar to the end of the story.
The position lasts only while the page is open.
Printing restores continuous flow. If you insert a WordPress **Page Break**,
each part opens at its own address and has its own screen count. The numbered
**Parts** links follow the text in both reading modes. Without JavaScript
the standard WordPress links remain available.

Following a **Parts** link can lose the return path to the archive or
collection. Close reader may then open the related publication or home page.
For a story that should keep its return path, use H2 and H3 headings in
one document. Reader can still paginate it automatically.

Swipe left to advance or right to go back. A swipe can start over the text
or in either margin. With a mouse, drag from a side edge. You can hold the
page in place or drag it back to cancel. You can also use the page buttons.

Press Right Arrow or Page Down to advance, and Left Arrow or Page Up to go
back. When a settings tab has focus, Left and Right switch tabs. Press Escape
to close the panel and resume paging immediately from the keyboard.

The moving sheet slides over the original document. For
ordinary paragraphs, Reader copies just the surrounding passage for the slide.
When a passage continues inside a Group block, its first paragraph keeps
the same position on the moving sheet, including in nested groups with padding.
The temporary sheet is inert, hidden from assistive technology and removed
after the gesture. Document length does not disable the effect. Reduced motion
uses immediate page changes.

On phones in paginated mode, Reader disables selection and the long-press
menu on story and cover text. Switch to scrolling mode to select text.
Text selection remains available on tablets and computers.

Fullscreen is offered only where the browser supports and permits it, and only
starts after a user action. A rejected request leaves ordinary reading usable.
In fullscreen, the control strip hides; tapping text or pressing Tab reveals
it. Links, selection and scrolling do not toggle it. The first entry shows a
brief translated hint. The page count remains visible in paginated mode.
Leaving fullscreen restores the strip. Device behavior still depends on the
browser's Fullscreen API support.

## Cover page

The **Cover page** column shows whether the cover is enabled. It is off
by default. A cover can use text alone or include a local image. You can set
the title, author, short line, colors, fonts and layout. A separate phone image and phone-specific
title breaks are optional. Playfair Display, Cormorant Garamond, Montserrat and
Ruslan Display are bundled locally with their licenses.

The cover page is outside the story page count and independent of text size,
alignment and palette settings. It remains above the story in scrolling mode
and without JavaScript. Its editor groups controls into Text, Fonts, Image and
Composition with responsive previews.

## Import

Import creates a new draft, never replaces an existing document. Uploads are
processed on the server in temporary storage and are not added to the public
Media Library. The limit is 2 MB, or the server upload limit if lower.

DOCX supports paragraphs, bold, italic, explicit line breaks and Heading 1/2
styles, including inherited styles. Headings become H2/H3. Fonts, sizes, colors
and page layout are not imported. Page/section breaks and headers/footers
produce omission notices.

Images, tables, lists, links, footnotes/endnotes, equations, tracked changes,
comments and other unsupported semantic formatting stop DOCX import before a
draft is created. Protected files, macro-enabled documents and invalid packages
are rejected. Package limits are 512 entries, 20 MB expanded total and 2 MB per
part.

TXT accepts UTF-8 with or without a BOM. Empty lines separate paragraphs; a
single line break stays within a paragraph. Line endings are normalized.
Markdown, HTML and entity-like text remain literal text; headings and emphasis
must be added in the editor. Invalid UTF-8, unsupported control characters and
empty files are rejected.

## Storage and limits

Reader adds no analytics, cookies, browser storage or background requests.
Fonts and scripts are local. Other plugins, embedded content and server logs
are outside its control; use local media when avoiding third-party requests.

Content remains in `post_content`. The related publication and document language
use `_kilka_reader_publication` and `_kilka_reader_language` metadata; editor
writes require WordPress capabilities and nonce checks. Controls and temporary
page-turn layers and suggested word breaks exist only in the open document.

Pagination targets horizontal, left-to-right prose. Complex layouts and long
documents need their own device checks. EPUB generation is not included.
