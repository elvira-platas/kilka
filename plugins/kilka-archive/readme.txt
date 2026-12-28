=== Kilka Archive ===
Contributors: elvira-platas
Tags: exhibitions, archives, reading
Requires at least: 6.6
Tested up to: 7.2
Requires PHP: 8.0
Stable tag: 0.2.0
License: GPLv2 or later
License URI: https://www.gnu.org/licenses/gpl-2.0.html

An archive page for past Kilka Exhibitions and editions of Kilka Reader stories.

== Getting started ==

1. Activate Kilka Archive with your current theme. Activate Kilka Exhibitions for shows, Kilka Reader for stories and collections, or both. Until you publish an entry, the archive page shows an empty list message.
2. Open Archive > Settings. Choose a dedicated published page. To create a new page instead, leave the selection empty, check “Create and publish /archive/ if no page is selected” and save. The checkbox is off by default. The page title and optional introduction are editable under Pages. Choose a current exhibition, headings, language and section order. You can link to past exhibitions at the end of an open exhibition.
3. In Archive > Exhibitions, choose an exhibition and enter its actual dates. Prepare a scroll from the saved exhibition or pick a reduced image in Media Library. A separate phone image is optional. Choose whether the title, dates and description should appear above the scroll or to its left. Narrow screens always place the text above the scroll. Review the cover, alternative text and both previews.
4. Close immediately or schedule the switch for the day following the last day, in the WordPress time zone. The first uncached request after that day checks the saved capture against the exhibition. Changing the saved sequence before closure requires a fresh capture. Exclude the exhibition and archive pages from full-page caches if scheduling is used.
5. In Archive > Editions and stories, select one published Reader page or create a collection. Pick the stories, arrange the contents and select a cover and publication date. A PDF or EPUB from Media Library is optional, subject to the media types enabled on the site. A date on an edition controls its label and sorting. Publication is manual.

== Site navigation ==

The archive overview shows up to three past exhibitions and two editions, newest first. Exhibition closing dates and edition release dates use the site language and date format from Settings > General. The optional hint appears only for sections with more entries. Choose text, an arrow or both. For hints with text, select “Show exhibition and edition counts” to display each section’s total. One checkbox controls both sections.

The optional link at the end of an open exhibition opens the full list of past exhibitions. Both the hint and the exhibition link are off by default. Existing saved choices are preserved.

Each heading on the archive page links to a separate view of that section. The views use the same entries and heading settings as the archive. Readers can follow the back link from a section to its heading in the full archive. No extra WordPress pages are required.

Add the archive page to your theme's menu. With a block theme, use the Navigation block in the Site Editor. With a classic theme, use Appearance > Menus. For Exhibitions, add a custom link using the shared address shown in Archive > Settings (by default /exhibitions/ with pretty permalinks). This link opens the current exhibition. When it closes or no exhibition is selected, the same link opens past exhibitions in the archive. Individual exhibition links always point to the original exhibition or its scroll.

When you change themes, keep the plugins you use active and check the menu in the new theme. Block themes supply their own header, footer and navigation. The page and single templates must include the Post Content block for the archive, collections and past shows to appear. Classic themes supply the header and footer through their standard PHP templates.

If you used the automatic links in the preview version, add the links you want to keep to the WordPress menu. This plugin leaves saved menus unchanged.

== Storage and limits ==

Administrators manage the archive. The archive uses a site option, draft and published post metadata, normal pages and media attachments. Draft edits are separate from published data. The plugin does not duplicate story text. Editing a source story changes it wherever it is used.

The capture tool renders the saved Kilka image, caption, text and pause blocks using measured positions in a same-origin browser frame. It creates reduced images locally and sends them to the site's Media Library. Cross-origin images, custom blocks and very long exhibitions may need a manually prepared scroll. Keep generated images until they are no longer in use. Clearing a selection leaves the attachment in Media Library.

Closing changes the presentation at the existing exhibition URL. Original content is retained for reopening. Media URLs remain accessible, including draft uploads. This plugin provides no access control for the source files. Deactivation restores the normal WordPress templates and leaves saved settings, entries and media intact. Reopen or unpublish sensitive exhibitions before disabling the plugin.

Keep at least one story in each published collection available in Reader. If you unpublish every story or deactivate Reader, the collection stays listed with empty contents. Withdraw the collection first if it has no download.

For stories opened from the archive or a collection, following a WordPress Page Break link can change where Close reader leads. Use headings for chapters in a single document to preserve the return link during ordinary reading.

== Translations ==

English and Russian (ru_RU) are included. Choose the site language in Settings > General and your dashboard language in Users > Profile. Saved content keeps its original wording.

In Archive > Settings, choose the WordPress default or Russian for the Archive interface. Dates still follow the site language and date format. Clear a custom heading to use its translated default.

To add a language, start with languages/kilka-archive.pot. See https://github.com/elvira-platas/kilka/blob/main/docs/translations.md for file names and installation.

== Changelog ==

= 0.2.0 =
* Show up to three past exhibitions and two editions on the archive index. Link each heading to the full section and offer optional counts.
* Return readers to the section they opened. The optional link after an exhibition now opens all past exhibitions and defaults to off.
* Use the site's language and date format for dates, even with Russian archive labels. Preserve custom headings.
* Require an explicit choice before creating and publishing /archive/. Keep the existing page and menu items on upgrade.
* Use the active theme's header and footer with block templates. Expand the Russian translation and include a translation template.

= 0.1.0 =
* First release with exhibition scrolls, scheduled closing, stories and collections.

== Credits ==

OpenAI Codex generated and tested the code. Elvira is the project owner and maintainer. She sets requirements, evaluates results and decides what to publish. She does not write the code.
