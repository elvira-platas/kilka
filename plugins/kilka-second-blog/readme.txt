=== Kilka Second Blog ===
Contributors: elvira-platas
Tags: custom post type, taxonomy, blog
Requires at least: 5.7
Tested up to: 7.2
Requires PHP: 5.6
Stable tag: 1.2.0
License: GPLv2 or later
License URI: https://www.gnu.org/licenses/gpl-2.0.html

Adds the "Second Blog" content layer for the Kilka theme by registering a dedicated post type, taxonomies, and contextual helpers.

== Description ==

Kilka Second Blog works with the Kilka theme or another WordPress theme. It can be installed independently.

Second Blog entry text uses locally bundled IBM Plex Sans by default. The editor's
Second Blog typography panel offers Literata, IBM Plex Sans, Kelly Slab,
Bad Script and Hachi Maru Pop for the entry text. Paragraph font controls
offer the same five families. The Classic block has a Paragraph font menu; Paragraph blocks
have the same choice in their block settings. Heading blocks also offer all
five families through Heading font, preserving their heading level and size.
Choose Use entry font to reset.
Entry title font defaults to Use entry font, or can independently use any of
the five families. It applies to entry titles in Kilka, compatible classic
templates, the WordPress Post Title block on WordPress 6.2 or later and
previews in the editor. Title sizes and spacing
stay controlled by the theme. Metadata, tags, site/section headings and site
controls retain the theme's typography.

Bad Script paragraphs have the same modest size increase whether inherited
from the entry or chosen individually. Second Blog prose uses an 18px mobile
base size. All five families are available without content-length restrictions. Static families
use their original Regular face without simulated bold or italic; semantic
emphasis is preserved in the content. Literata and IBM Plex Sans include real
normal, bold and italic faces. Fonts are served from the site's own plugin
directory; there are no external font requests, analytics or storage.

Entry font selection is portable post metadata; paragraph choices are stored
as HTML classes. Deactivation leaves the text intact, using the active theme's
fonts. The font files, OFL licenses and source notices are in assets/fonts/.

== Development ==

Code for this plugin was generated and modified by OpenAI Codex and Google Gemini. These tools were also used for code review, documentation and testing. Elvira is the project owner and maintainer: she sets requirements, evaluates results and decides what to publish. She does not write the code.

It registers:

* `world_note` custom post type (Second Blog)
* `world_note_category` taxonomy
* `world_note_tag` taxonomy

It also provides contextual helpers used by the theme:

* contextual search post type handling
* second-blog taxonomy query filtering
* term links with preserved post type context
* slug setting integration and rewrite rule maintenance

== Translations ==

English and Russian (ru_RU) are included. Choose the site language in Settings > General and your dashboard language in Users > Profile. Saved content keeps its original wording.

To add a language, start with languages/kilka-second-blog.pot. See https://github.com/elvira-platas/kilka/blob/main/docs/translations.md for file names and installation.

== Installation ==

1. Upload the `kilka-second-blog` folder to `/wp-content/plugins/` or install from the Plugins screen.
2. Activate the plugin through the "Plugins" screen in WordPress.
3. Go to `Settings -> Reading` and adjust the Second Blog slug if needed.
4. Add the Second Blog archive to your menu in Appearance > Menus or in the Site Editor's Navigation block. Choose the label and position there. Existing WordPress menu items are preserved.

== Frequently Asked Questions ==

= Is this plugin required by the theme? =

The Kilka theme works without this plugin, but Second Blog features require it.

= Can I change the Second Blog URL slug? =

Yes. Use `Settings -> Reading` and update the "Second Blog URL Slug" field.

= Will content stay if I switch themes? =

Yes. Keep this plugin active. The new theme uses its own archive and single-entry templates. The introduction, source note and compact menu in the Kilka theme are specific to that theme.

== Changelog ==

= 1.2.0 =
* Added Russian translations for Second Blog, including entry types and font settings.
* Applied the chosen entry title font to the WordPress Post Title block on WordPress 6.2 and later.
* Improved screen reader labels for Continue Reading arrows, custom More text and untitled entries.

= 1.1.0 =
* Removed the automatic Second Blog link from the primary menu. Saved menu items and contextual search are preserved.

= 1.0.0 =
* Initial public release as a companion plugin.
* Registers `world_note` CPT and related taxonomies.
* Adds contextual helper functions used by the Kilka theme.

== Upgrade Notice ==

= 1.1.0 =
If your menu relied on the automatic link, add Second Blog Archives to the primary menu in WordPress.

= 1.0.0 =
Initial release.
