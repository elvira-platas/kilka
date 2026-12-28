# Languages and translations

The development version includes English and Russian (`ru_RU`) for the theme
and all four plugins. Reader retains its partial German (`de_DE`) translation
from 1.4.0, including its reading controls. Each component can be translated
independently.

## Choose a language

| Setting | What it changes |
|---|---|
| Settings → General → Site Language | Public interface, including search, navigation and screen reader labels |
| Users → Profile → Language | Your WordPress dashboard, editor and theme settings |
| Archive → Settings → Interface language | Leave this at WordPress default to follow the settings above. Selecting Russian overrides Archive labels in both the dashboard and public views. |
| Reader → Reader settings → Text language | Reading controls follow the language of the text when available, then the site language, then English. The rest of the site keeps its own language. |

Changing the language preserves posts, links, menu items and custom labels.
Clear a custom Archive heading to use the translated default again. Existing
saved headings are treated as custom text. Archive dates use the site
language and the date format under Settings → General.

The translations are stored locally. Kilka does not request the visitor's
location or browser language or send text to a translation service.

## Translate one component

1. Download the component ZIP from [Releases](https://github.com/elvira-platas/kilka/releases)
   or use the matching source version. Open its POT template in a translation
   editor such as Poedit and create a translation for your WordPress locale.
2. Save the editable PO file. Use the existing catalogs as examples for tone
   and punctuation. Keep placeholders such as `%s`, `%1$s` and `%2$s`, HTML
   tags and any meaningful spaces. Follow the translator notes and complete
   every plural form. The same English word may need different translations in
   different contexts.
3. Compile the MO file in the editor. Keep the PO as your working copy. For
   Exhibitions, also create the two editor JSON files as described below.
4. Install your files outside the component directory so an update preserves
   your work. The table uses French (`fr_FR`) as an example.

| Component | Template relative to the component | Install under `wp-content/languages/` |
|---|---|---|
| Kilka | `languages/kilka.pot` | `themes/kilka-fr_FR.mo` |
| Second Blog | `languages/kilka-second-blog.pot` | `plugins/kilka-second-blog-fr_FR.mo` |
| Exhibitions | `translations/kilka-exhibitions.pot` | `plugins/kilka-exhibitions-fr_FR.mo` and editor JSON |
| Reader | `languages/kilka-reader.pot` | `plugins/kilka-reader-fr_FR.mo` |
| Archive | `languages/kilka-archive.pot` | `plugins/kilka-archive-fr_FR.mo` |

WordPress uses the shorter name `fr_FR.mo` **inside the theme**. For a copy
in the site languages directory use the prefixed name in the table. Take a
backup before replacing existing language files. Keep your PO separately
in case a language pack update replaces a site copy.

## Exhibitions editor

The same PO supplies the PHP screens, block names and JavaScript controls.
To contribute, you can send just the PO. A maintainer can produce the
installation files. To build them yourself, place your PO at
`plugins/kilka-exhibitions/translations/kilka-exhibitions-fr_FR.po`
in a checkout with the tools listed below and run the following command.

```sh
python3 scripts/translations.py compile --domain kilka-exhibitions --locale fr_FR
```

Copy the MO and the following files from that directory to
`wp-content/languages/plugins/` on your site.

- `kilka-exhibitions-fr_FR-kilka-exhibitions-editor-blocks.json`
- `kilka-exhibitions-fr_FR-kilka-exhibitions-editor-settings.json`

A partial translation produces JSON only for scripts with translated messages.
Open the editor again and check the image block, pause length and exhibition
information panel. Untranslated messages use English.

## Test and share

Choose the new language in WordPress. Test search with no results, a missing
page, comments with several counts and the theme settings. Check the plugins
you use, including long labels on a phone. For Reader, try a text whose
language differs from the site language.

When the template changes, update your PO from the new POT in your editor.
Review new or uncertain translations before compiling again. To contribute,
open a [pull request](https://github.com/elvira-platas/kilka/pulls) with the
PO, component name, locale and source version. Check the PO header for
private contact details before sharing.

## Maintainer checks

The scripts use Git, Python 3 with polib 1.2 and GNU gettext. On Ubuntu,
install `python3-polib` and `gettext` for the system Python. These are
development tools. The installed site needs none of them.

The template generator reads tracked PHP and JavaScript, theme and plugin
headers, theme patterns, page templates and block metadata. Give new editor
scripts their WordPress handles in `SCRIPTS`. The checks require complete
Russian translations. They also verify the partial German Reader catalog.
After source changes, run the first command and update the PO files before
running the remaining commands.
The package builder reads tracked files. Include new templates, catalogs and
compiled files in the working index before building.

```sh
python3 scripts/translations.py pot
python3 scripts/translations.py compile
./scripts/build-packages.sh
python3 scripts/translations.py check --packages dist
node scripts/test-translations.mjs
```

The last command uses the [development dependencies](../README.md#development)
and a disposable WordPress installation. It checks locale selection, plural
forms, editor translations, Archive overrides and a separate Reader catalog.
The site-wide catalogs and test content exist only in that test installation.
