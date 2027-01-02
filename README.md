# Kilka

A WordPress theme for a blog, with four optional plugins.

## Components

| Component | Version | Purpose |
|---|---|---|
| Kilka | 1.5.0 | Blog layouts, navigation, light and dark color schemes |
| Kilka Second Blog | 1.2.0 | A separate blog with its own entries, taxonomies and typography |
| Kilka Exhibitions | 0.3.0 | Sequences of images, text and pauses, with an information panel in Kilka |
| Kilka Reader | 0.3.0 | Reading pages with contents, pagination, text settings and DOCX/TXT import |
| Kilka Archive | 0.2.0 | Past exhibitions, individual stories and collections |

The theme works without the plugins. Install each plugin separately.
Archive uses Exhibitions for shows and Reader for stories. Reader and
Archive require WordPress 6.6 or later. Reader requires PHP 7.4 or later,
and Archive requires PHP 8.0 or later.

## Installation

Download the packages from [GitHub Releases](https://github.com/elvira-platas/kilka/releases).
See the [Kilka 1.5.0 release notes](docs/releases/v1.5.0.md) for changes,
upgrade instructions and known limitations.

1. Install any plugins you need through **Plugins → Add New Plugin → Upload Plugin**.
2. Install `kilka.zip` through **Appearance → Themes → Add New Theme → Upload Theme**.
3. Activate the selected plugins and theme.

Use the individual ZIP files. GitHub's **Source code** archives contain the
whole development repository and are not WordPress installation packages.
`SHA256SUMS` lists checksums for the five release ZIPs.

## Using other themes

You can keep your current theme and install just the plugins you need.
Keep the relevant plugins active when switching themes.
Saved entries, settings and URLs stay in WordPress. Check the menu in the new
theme, which may have different menu locations.

## Credits and license

Kilka is a fork of the original theme by [Asha Themes](https://ashathemes.com/).
Elvira is the project owner and maintainer, not the programmer.
Original copyright notices are preserved.
The theme and plugins use GPL-2.0-or-later; bundled libraries and fonts have
[separate notices](THIRD-PARTY-NOTICES.txt).

Code for this theme and its companion plugins was generated and modified by
OpenAI Codex and Google Gemini. These tools were also used for code review,
documentation and testing.
