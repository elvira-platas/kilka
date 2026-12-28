=== Kilka ===

Contributors: elvira-platas
Tags: custom-background, custom-logo, custom-menu, featured-images, threaded-comments, translation-ready, blog, sticky-post, right-sidebar, full-width-template, one-column, two-columns, custom-colors
Requires at least: 5.7
Tested up to: 7.2
Requires PHP: 5.6
Stable tag: 1.5.0
License: GNU General Public License v2 or later
License URI: https://www.gnu.org/licenses/gpl-2.0.html

== Description ==

Kilka is a WordPress blog theme maintained as a fork.
Based on the original theme by Asha Themes, it provides blog layouts, responsive navigation, light and dark color schemes, and templates for the optional Second Blog, Exhibitions and Reader plugins. The plugins are installed separately.
The optional Kilka Archive plugin presents past exhibitions and story collections on a dedicated page.

== Attribution ==

Original theme: Kilka
Original author: Asha Themes
Original author website: https://ashathemes.com/
Fork maintainer: Elvira
Fork repository: https://github.com/elvira-platas/kilka
Code development: Code for this fork and its companion plugins was generated and modified by OpenAI Codex and Google Gemini. These tools were also used for code review, documentation and testing. Elvira is the project owner and maintainer: she sets requirements, evaluates results and decides what to publish. She does not write the code.

== Translations ==

English and Russian (ru_RU) are included. Choose the site language in Settings > General and your dashboard language in Users > Profile. Saved content keeps its original wording.

To add a language, start with languages/kilka.pot. See https://github.com/elvira-platas/kilka/blob/main/docs/translations.md for file names and installation.

== Installation ==

1. In your admin panel, go to Appearance > Themes and click Add New.
2. Click Upload Theme, select the theme .zip file, and click Install Now.
3. Click Activate.

== Changelog ==

= 1.5.0 =
* Added Russian translations for the public site and the Customizer.
* Added separate logos for the main blog and archive index, with light and dark images and sizes for phones and larger screens.
* The site title size in Site Identity now sets a maximum. Large titles scale down on narrower screens and wrap beside the menu.
* Improved keyboard navigation, submenu controls and focus when closing the menu. Parent links can open their own pages.
* Added separate light and dark colors for Continue Reading links in the main blog. Improved contrast in the footer and on the 404 page.
* Distinguished empty blogs from searches with no results. Fixed the Second Blog source note's return link when the introduction has no description.
* Comment avatars are off by default, including after an upgrade. To restore them, enable Show avatars in comments under Appearance > Customize > Kilka Theme Options > Comments. Avatars must also be enabled in Settings > Discussion. WordPress uses Gravatar by default. Kilka leaves the site-wide setting unchanged.

= 1.4.0 =
* Added Kilka Archive 0.1.0 to the collection as a separate plugin.
* Paired the theme with Second Blog 1.1.0. Manage section links in the WordPress primary menu.

= 1.3.1 =
* Updated the theme credits and documentation.
* Paired the theme with the optional Kilka Reader 0.2.0 release. The theme layout is unchanged.

= 1.3.0 =
* Added light, dark, and automatic color schemes, including legacy post colors and local embedded posts.
* Added dedicated presentation for the optional Exhibitions and Reader plugins.
* Refined responsive navigation and reading layouts.
* Removed the footer heart and public emoji CDN fallback.
* Published separate installation packages for the theme and companion plugins.

= 1.2.11 =
* Added an optional Second Blog disclosure field in the Customizer.
* Displayed the disclosure separately below the Second Blog description on archive and single-entry views.
* Added understated metadata-style presentation for literary-project notices.

= 1.2.10 =
* Restored a polished mobile menu while keeping the site title centered.
* Unified the responsive menu button and dropdown styling across desktop and mobile layouts.
* Added a translatable accessible label to the responsive menu control.

= 1.2.9 =
* Added an accessible responsive back-to-top button with reduced-motion support.
* Fixed screen-reader-only labels that caused horizontal overflow on mobile layouts.
* Improved cache busting for the editor stylesheet and the main theme script.

= 1.2.8 =
* Added an independent widget area for Second Blog pages.
* Kept the main blog's existing widgets in a separately named sidebar.
* Refined post title and content heading hierarchy, alignment, and color.
* Preserved authored capitalization for headings inside post content.
* Simplified single-post footers to show only unlabeled tags.
* Limited large featured images on single posts and archive previews without cropping or upscaling them.

= 1.2.7 =
* Reorganized theme-specific Customizer controls into a clearer options panel.
* Moved site-title typography controls into the standard Site Identity section.
* Combined background color and image controls into a single Background section.

= 1.2.6 =
* Improved single-post readability with larger responsive text and more comfortable spacing.
* Aligned the block editor's body typography with published posts.

= 1.2.5 =
* Reduced the site-title font selector to six distinct Latin and Cyrillic options.
* Corrected local font subsets and weights and removed unused font assets.

= 1.2.4 =
* Disabled WordPress pingback XML-RPC methods and pingback auto-discovery.

= 1.2.3 =
* Updated bundled Bootstrap to 4.6.2.
* Corrected the bundled SlickNav asset version to 1.0.10.
* Added package-content validation to the build script.

= 1.2.2 =
* Updated theme and readme metadata for fork attribution.
* Added explicit fork notice in style.css.
* Updated references to secure License URI.

= 1.2.1 =
* Upstream metadata baseline from original Kilka package.

== Copyright ==

Kilka WordPress Theme, Copyright 2021 Asha Themes.
Fork modifications, Copyright 2026 Elvira.
Kilka is distributed under the terms of the GNU GPL.

== Credits ==

* Original theme: Kilka by Asha Themes, https://ashathemes.com/
* Based on Underscores, https://underscores.me/, (C) Automattic, GPLv2 or later
* normalize.css, https://necolas.github.io/normalize.css/, MIT
* Bootstrap v4.6.2, https://getbootstrap.com/, MIT
* SlickNav v1.0.10, http://slicknav.io/, MIT
* Bundled Google Fonts families are listed in THIRD-PARTY-NOTICES.txt with
  licensing guidance.
