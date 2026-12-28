# Exhibitions

This document describes Kilka Exhibitions 0.2.0 with Kilka 1.4.0.
Development takes place on `main`.

## Responsibilities

The plugin registers the `kilka_exhibition` post type, metadata and editor
blocks. It owns the saved content, structural styles and helpers for captions
and credits. Link directly to an exhibition to keep its URL after closing.
The optional [Archive plugin](../plugins/kilka-archive/readme.txt) can show
a reduced scroll there. Its shared exhibitions address opens the current
show or the archive between shows.

The theme supplies `single-kilka_exhibition.php`, the shared site header and
footer, image shadows and the information panel. It omits ordinary post
metadata, blog sidebars, post navigation and comments. A visually hidden H1
preserves the exhibition title.

The plugin is independent of Second Blog and Reader. Switching themes leaves
content editable while the plugin is active. Blocks retain their saved markup
and structural styles; another theme does not automatically receive Kilka's
information dialog or full exhibition presentation.

Install `kilka-exhibitions.zip` separately from `kilka.zip`. See
[release packaging](github-release-plan.md) for all five project packages.

## Content model

Each new Exhibition contains one locked **Sequence**. Its children can only
be **Image Space**, **Text Space** and **Pause Space**, which can be added and
reordered in the block editor.

The design uses intervals between works rather than a gallery grid. The
original references were `ma` (an active interval), tokonoma (a place for one
focused encounter) and emaki (a sequence revealed at the viewer's pace).
They guide spacing, not decorative styling.

### Exhibition information

The document sidebar provides:

- optional public information heading, separate from the administrative title;
- brief description, stored as the standard excerpt;
- creator and rights notice;
- information-panel visibility.

An empty public heading hides the visible heading in the panel; the dialog
still has an accessible name. Exhibition-level credits appear once. Image-level
overrides appear only beside the relevant work.

Wall-tone and search-summary metadata are registered, but their editor
controls are not implemented. They should not be described as available
settings.

### Image Space

Select an image from the Media Library and supply meaningful alt text. Controls
include:

- image presence from 35 to 100, in steps of 5;
- left, centre or right placement;
- short, normal or long interval after the image;
- caption mode: information panel, visible or hidden;
- optional creator and rights overrides.

Width and viewport height both constrain image size. Visible captions follow
the displayed image width, including portrait images limited by height.

| Caption mode | Visible output | Saved markup |
|---|---|---|
| Information panel | Ordered list in the theme's information panel | Accessible `figcaption` |
| Visible | Below the image, without duplication in the panel | `figcaption` |
| Hidden | No visual caption | Visually hidden `figcaption` |

Kilka renders the dialog from the plugin's caption and credit data. In the
development version, themes without a dedicated exhibition template get an
expandable information section after the Sequence. A theme that supplies
its own panel can declare `add_theme_support( 'kilka-exhibition-information' )`.
The plugin also defers to a theme's `single-kilka_exhibition.php` template.
The fallback respects the panel setting and includes only panel captions.

### Text Space

Text Space supports paragraphs, quotations and section markers. Controls cover
width, horizontal placement, left or centre text alignment, interval after the
text, and these presets:

- text scale: small, normal, large or statement;
- minimum height: by content, half viewport or full viewport;
- vertical position: top, centre or bottom;
- marker: none or a short line.

Height uses `min-height` so long or enlarged text can grow. Vertical position
is disabled when height follows content. Arbitrary pixel sizes, frames and
per-block decorative CSS are not editor options.

### Pause Space

An empty interval with four lengths named Short, Normal, Long and Extra long.

## Theme presentation

Exhibitions use the light wall color `#FAFAF8`, independently of the site's
saved light/dark preference. The color switcher is absent on exhibition pages;
the visitor's preference still applies elsewhere.

The site title starts at the upper left and scrolls with the header. The global
menu and information button stay fixed on the right. Images have a two-layer
shadow without frames or hover animation. Smaller screens use shorter shadow
offsets. The [site style guide](site-style-guide.md#выставка) lists the layout
and [background colors](site-style-guide.md#фоны). The theme sets the
[shadow values](../assets/css/color-schemes.css) and applies them to
[exhibition images](../assets/css/kilka-style.css).

The information panel contains the optional heading and description, shared
credits, and an ordered list of works. It closes with its button, the backdrop
or Escape, keeps focus inside while open and returns focus on close. Without
JavaScript, information remains available in the page.

The shared site footer follows the sequence and any optional link to past
exhibitions. It scrolls with the page. Measure the pause after the last
work separately from the space between the link and the footer.

In Kilka 1.4.0 with Archive active, **Archive → Settings** controls the
link and its label. The link is enabled by default and appears when an
archive page and past exhibitions are available. It leads to the exhibitions
heading on the archive index. In the development preview, that heading
also links to a separate page listing all past exhibitions.

The [approved design](site-style-guide.md#ссылка-в-конце-выставки) turns
the link off by default. When enabled, it will lead directly to the full
list of past exhibitions. The link will sit after the author's pause,
centered on the wall with 48 px between its click area and the footer.

After closing, the scroll at the original exhibition URL currently keeps
the light wall and fixed menu. The catalogue follows the site's color
preference. See the [site style guide](site-style-guide.md) and
[visual checks](style-checks.md) (Russian).

## Editing and checks

1. Create an Exhibition and enter its administrative title.
2. Add Image, Text and Pause Spaces to the Sequence.
3. Set alt text, caption modes and intervals.
4. Fill in Exhibition information as needed.
5. Reorder with the editor or List View and preview on desktop and mobile.
6. Publish and add a link where the exhibition should be reached.

Before a release, check saving and reopening blocks, caption modes, credit
overrides, keyboard focus, no-JavaScript output, narrow screens and enlarged
text. Also check another theme: portable content and structural output should
remain usable without assuming Kilka's dialog exists.

## Remaining work

- Editor controls and presentation rules for wall tone and search summary.
- Further validation of the complete information experience with other themes.
- Additional space types only when needed by actual content.
