=== Kilka Archive ===
Contributors: elvira-platas
Tags: exhibitions, archives, reading
Requires at least: 6.6
Requires PHP: 8.0
Stable tag: 0.1.0
License: GPLv2 or later
License URI: https://www.gnu.org/licenses/gpl-2.0.html

An archive page for past Kilka Exhibitions and editions of Kilka Reader stories.

== Getting started ==

1. Activate this plugin alongside the Kilka theme and the companion plugins for the types of content you use.
2. Open Archive > Settings. Choose a dedicated published page or create /archive/. Its title and optional introduction are editable under Pages. Choose a current exhibition, headings, language and section order. You can link to past exhibitions at the end of an open exhibition.
3. In Archive > Exhibitions, choose an exhibition and enter its actual dates. Prepare a scroll from the saved exhibition or pick a reduced image in Media Library. A separate phone image is optional. Choose whether the title, dates and description should appear above the scroll or to its left. Narrow screens always place the text above the scroll. Review the cover, alternative text and both previews.
4. Close immediately or schedule the switch for the day following the last day, in the WordPress time zone. The first uncached request after that day checks the saved capture against the exhibition. Changing the saved sequence before closure requires a fresh capture. Exclude the exhibition and archive pages from full-page caches if scheduling is used.
5. In Archive > Editions and stories, select one published Reader page or create a collection. Pick the stories, arrange the contents and select a cover and publication date. A PDF or EPUB from Media Library is optional, subject to the media types enabled on the site. A date on an edition controls its label and sorting. Publication is manual.

== Site navigation ==

Manage the primary menu in Appearance > Customize > Menus. Add the archive as a page. For Exhibitions, add a custom link using the shared address shown in Archive > Settings (by default /exhibitions/ with pretty permalinks). This link opens the current exhibition. When it closes or no exhibition is selected, the same link opens past exhibitions in the archive. Individual exhibition links always point to the original exhibition or its scroll.

If you used the automatic links in the preview version, add the links you want to keep to the WordPress menu. This plugin leaves saved menus unchanged.

== Storage and limits ==

Administrators manage the archive. The archive uses a site option, draft and published post metadata, normal pages and media attachments. Draft edits are separate from published data. The plugin does not duplicate story text. Editing a source story changes it wherever it is used.

The capture tool renders the saved Kilka image, caption, text and pause blocks using measured positions in a same-origin browser frame. It creates reduced images locally and sends them to the site's Media Library. Cross-origin images, custom blocks and very long exhibitions may need a manually prepared scroll. Keep generated images until they are no longer in use. Clearing a selection leaves the attachment in Media Library.

Closing changes the presentation at the existing exhibition URL. Original content is retained for reopening. Media URLs remain accessible, including draft uploads. This plugin provides no access control for the source files. Deactivation restores the normal WordPress templates and leaves saved settings, entries and media intact. Reopen or unpublish sensitive exhibitions before disabling the plugin.

== Changelog ==

= 0.1.0 =
* First release with exhibition scrolls, scheduled closing, stories and collections.

== Credits ==

OpenAI Codex generated and tested the code. Elvira is the project owner and maintainer. She sets requirements, evaluates results and decides what to publish. She does not write the code.
