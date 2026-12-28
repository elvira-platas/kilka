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

| Plugin | What to expect after a theme change |
|---|---|
| Second Blog | The active theme displays the entries and their archive. The Kilka introduction and menu layout belong to the Kilka theme. |
| Exhibitions | The sequence stays in the post. Themes without an exhibition template get an expandable information section when enabled. |
| Reader | The plugin supplies a distraction-free reading template if the theme has none. |
| Archive | Use Exhibitions for past shows and Reader for stories and collections. A block theme needs a Post Content block in the page and single templates. |

## Languages

The theme and all four plugins include English and Russian (`ru_RU`).
Reader also retains its existing German controls.
Choose **Settings → General → Site Language** for
visitors and **Users → Profile → Language** for the dashboard.

Each ZIP includes its own translation template. See the
[language and translation guide](docs/translations.md) to add a language,
keep local translations across updates or contribute a translation.

## Settings

- Manage navigation under **Appearance → Customize → Menus** in Kilka or
  in the Site Editor's Navigation block with a block theme. If you relied
  on the automatic Second Blog link, add the Second Blog archive to your
  menu when upgrading. Existing menu items are preserved.
- Set optional logos for the main blog and the archive index under
  **Appearance → Customize → Kilka Theme Options**. You can use different
  images for the light and dark schemes.
- Comment avatars are off by default, including
  after an upgrade from 1.4.0. To show them, select **Appearance → Customize →
  Kilka Theme Options → Comments → Show avatars in comments**. WordPress must
  also allow avatars under **Settings → Discussion**. WordPress uses Gravatar
  by default. Loading an avatar directly from that service shares the visitor’s
  IP address with it. Kilka leaves the site-wide setting unchanged.
- **Second Blog:** create entries under Second Blog. Set its URL slug in
  Settings → Reading, its introduction in Kilka's Customizer, and fonts in the
  entry editor. An optional source-note marker follows the introduction's
  description; the note appears before the footer.
- **Exhibitions:** create an Exhibition and arrange Image, Text and Pause
  Spaces inside its Sequence. Use Exhibition information for the description,
  credits and information-panel settings.
- **Reader:** open Reader to create or import a document, edit its cover and
  settings, and link it to a related publication.
- In **Archive → Settings**, select an archive page and a current exhibition.
  Add the page and the shared exhibitions address to your menu. That address
  opens the archive between shows. See [Kilka Archive](plugins/kilka-archive/readme.txt)
  for previews, scheduled closing and story collections.

## Development

Theme files are at the repository root; plugins are under `plugins/`.
Development takes place on `main`.

Build packages from a checkout with Bash, Git, rsync, ripgrep, zip and unzip:

```bash
./scripts/build-packages.sh
```

The command writes `kilka.zip`, `kilka-second-blog.zip`, `kilka-exhibitions.zip`,
`kilka-reader.zip` and `kilka-archive.zip` to `dist/`. It uses working-tree contents of tracked
files, so a local build can include uncommitted edits. It does not create
`SHA256SUMS` or publish a release.

GitHub Actions checks PHP, JavaScript and shell syntax, package contents and diff
whitespace. It checks the translation templates and compiled files, installs
the five packages on disposable WordPress and checks navigation after a theme
change. It also runs the Reader import, settings and browser tests.
See [translation checks](docs/translations.md#maintainer-checks).

### Reader regression tests

Use Node.js 24.18 or later and npm 11.16 or later. Install the locked development
dependencies, then run all four existing test suites with an installed Chrome or
Chromium executable:

```bash
npm ci --ignore-scripts
CHROME_PATH=/path/to/chrome npm test
```

Alternatively, install Playwright's matching headless Chromium with
`npx playwright install --with-deps --only-shell chromium`, then run `npm test`
without `CHROME_PATH`. GitHub Actions uses this browser installation method.

`npm run test:php` runs DOCX import, TXT import and settings tests in a fresh
[WordPress Playground](https://developer.wordpress.org/playground/handbook/guides/programmatic-playground-cli/)
installation with SQLite. It downloads WordPress on first use, starts a temporary
server and removes the test site afterward. No existing site or database is used.
The default is WordPress 7.1.5 / PHP 8.4; CI also checks the declared minimum:

```bash
KILKA_TEST_WP=6.6 KILKA_TEST_PHP=7.4 npm run test:php
```

`npm run test:browser` checks the existing local Reader fixtures at widths 390
and 1360, including chapter navigation, focus, pagination and fullscreen. It
does not require WordPress. Screenshots and failure traces are saved in
`test-results/reader/` and uploaded by CI. These checks cover Reader behavior,
not the complete theme or MySQL-specific integration. Test dependencies and
results are excluded from the WordPress installation ZIPs.

## Documentation

The style guide describes the current layouts and settings. The visual checks
document records earlier measurements and how to repeat them.

- [Kilka style guide](docs/site-style-guide.md) (Russian)
- [Visual checks and measurements](docs/style-checks.md) (Russian)
- [Preparing blog text in WordPress](BLOG-STYLES-REFERENCE.md) (Russian)
- [Color scheme history](docs/dark-theme-color-plan.md) (Russian)
- [Reading pages and Reader](docs/reading-template.md)
- [Exhibition content and presentation](docs/exhibition-architecture.md)
- [Archive setup and navigation](plugins/kilka-archive/readme.txt)
- [Release packaging](docs/github-release-plan.md)
- [WordPress.org publication checklist](docs/wp-org-next-steps.md)

## Credits and license

Kilka is a fork of the original theme by [Asha Themes](https://ashathemes.com/).
Elvira is the project owner and maintainer, not the programmer.
Original copyright notices are preserved.
The theme and plugins use GPL-2.0-or-later; bundled libraries and fonts have
[separate notices](THIRD-PARTY-NOTICES.txt).

Code for this fork and its companion plugins was generated and modified by
OpenAI Codex and Google Gemini. These tools were also used for code review,
documentation and testing. Elvira sets requirements, evaluates results and
decides what to publish. She does not write the code.
