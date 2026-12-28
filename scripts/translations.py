"""Extract, compile and verify Kilka's independent WordPress catalogs."""
import argparse
from collections import Counter
import json
from pathlib import Path
import re
import subprocess
from zipfile import ZipFile

import polib

ROOT = Path(__file__).resolve().parents[1]
DOMAINS = ("kilka", "kilka-second-blog", "kilka-exhibitions", "kilka-reader", "kilka-archive")
LOCALES = ("ru_RU",)
# Reader keeps the German controls shipped before collection-wide localization.
PARTIAL_LOCALES = {"kilka-reader": ("de_DE",)}
KEYWORDS = """__ _e esc_html__ esc_html_e esc_attr__ esc_attr_e _x:1,2c _ex:1,2c
              esc_html_x:1,2c esc_attr_x:1,2c _n:1,2 _nx:1,2,4c _n_noop:1,2 _nx_noop:1,2,3c""".split()
SCRIPTS = {
    "assets/js/editor-blocks.js": "kilka-exhibitions-editor-blocks",
    "assets/js/editor-settings.js": "kilka-exhibitions-editor-settings",
}


def require(condition, message):
    if not condition:
        raise SystemExit(message)


def key(entry):
    return entry.msgctxt, entry.msgid, entry.msgid_plural


def extract(root, domain):
    pot = polib.POFile(wrapwidth=0)
    pot.metadata = {"Project-Id-Version": domain, "MIME-Version": "1.0",
                    "Content-Type": "text/plain; charset=UTF-8", "Content-Transfer-Encoding": "8bit",
                    "X-Domain": domain}
    files = subprocess.check_output(
        ["git", "ls-files", "-z", "--", "*.php", "*.js"], cwd=root
    ).decode().split("\0")
    if domain == "kilka":
        files = [p for p in files if not p.startswith(("plugins/", "scripts/"))]
    for ext, language in ((".php", "PHP"), (".js", "JavaScript")):
        paths = [p for p in files if p.endswith(ext) and not p.startswith(("assets/js/bootstrap", "assets/js/jquery.slicknav"))]
        if not paths:
            continue
        args = ["xgettext", "--keyword", "--language=" + language, "--from-code=UTF-8",
                "--add-comments=translators:", "--no-wrap", "-o", "-"]
        data = subprocess.check_output(args + ["-k" + s for s in KEYWORDS] + paths, cwd=root).decode()
        if data:
            for entry in polib.pofile(data, encoding="utf-8"):
                pot.append(entry)

    # WordPress translates these headers and block fields outside explicit gettext calls.
    def headers(path, fields):
        source = path.read_text(encoding="utf-8")
        for field, context in fields.items():
            match = re.search(r"^[ \t*]*" + field + r":[ \t]*(.+)$", source, re.M)
            if match:
                line = str(source.count("\n", 0, match.start()) + 1)
                reference = (path.relative_to(root).as_posix(), line)
                pot.append(polib.POEntry(msgid=match[1].strip(), msgctxt=context,
                                         comment=field, occurrences=[reference]))

    if domain == "kilka":
        headers(root / "style.css", {"Theme Name": None, "Description": None, "Author": None})
        for path in sorted((root / "patterns").glob("*.php")):
            headers(path, {"Title": "Pattern title", "Description": "Pattern description"})
        for path in sorted((root / "page-templates").glob("*.php")):
            headers(path, {"Template Name": None})
    else:
        headers(root / (domain + ".php"), {"Plugin Name": None, "Description": None, "Author": None})
        for path in sorted((root / "blocks").glob("*/block.json")):
            block = json.loads(path.read_text(encoding="utf-8"))
            require(block["textdomain"] == domain, f"Incorrect domain in {path}")
            for field in ("title", "description"):
                pot.append(polib.POEntry(msgid=block[field], msgctxt="block " + field,
                                         occurrences=[(path.relative_to(root).as_posix(), "")]))

    combined = {}
    for entry in pot:
        if key(entry) in combined:
            combined[key(entry)].occurrences.extend(entry.occurrences)
        else:
            combined[key(entry)] = entry
    pot[:] = combined.values()
    return pot


def compile_catalog(path, pot, domain, locale):
    require(path.is_file(), f"Missing catalog {path}")
    po = polib.pofile(str(path), encoding="utf-8", check_for_duplicates=True)
    require(po.metadata.get("Language") == locale, f"{path}: expected Language {locale}")
    subprocess.run(["msgfmt", "--check", "--check-format", "-o", "/dev/null", str(path)], check=True)
    entries = {key(e): e for e in po if not e.obsolete}
    expected = {key(e) for e in pot}
    if locale in LOCALES:
        missing = expected - entries.keys()
        require(not missing, f"{path}: missing entries {list(missing)[:3]}")
        require(expected == entries.keys(), f"{path}: obsolete keys, update from the POT")
    require("Plural-Forms" in po.metadata, f"{path}: missing Plural-Forms header")
    if locale in LOCALES or locale in PARTIAL_LOCALES.get(domain, ()):
        forms = 3 if locale == "ru_RU" else 2
        require(re.match(rf"nplurals=\s*{forms};", po.metadata["Plural-Forms"]), f"{path}: expected {forms} plurals")
    scripts = {}
    for source in pot:
        e = entries.get(key(source))
        if locale not in LOCALES and (e is None or not e.translated()):
            continue
        translations = [e.msgstr] if not e.msgid_plural else [e.msgstr_plural[i] for i in sorted(e.msgstr_plural)]
        require(e.translated() and all(t.strip() for t in translations), f"{path}: untranslated or fuzzy {e.msgid}")
        for text in translations:
            tokens = r"%(?:[0-9]+\$)?[ds]|<[^>]+>"
            require(Counter(re.findall(tokens, text)) == Counter(re.findall(tokens, e.msgid)),
                    f"{path}: check placeholders and HTML in {e.msgid}")
        for file, _ in source.occurrences:
            if file.endswith(".js"):
                require(file in SCRIPTS, f"Add the registered script handle for {file} to SCRIPTS")
                handle = SCRIPTS[file]
                msgid = (e.msgctxt + "\x04" if e.msgctxt else "") + e.msgid
                scripts.setdefault(handle, {})[msgid] = translations

    # Use the same PO for PHP, block metadata and each editor script.
    base = domain + "-" + locale
    # Only server-side entries belong in the MO. Browser-only entries are in the JSON.
    server_keys = {key(e) for e in pot if any(not path.endswith(".js") for path, _ in e.occurrences)}
    po[:] = [e for e in po if key(e) in server_keys]
    yield (locale if domain == "kilka" else base) + ".mo", po.to_binary()
    for handle, messages in scripts.items():
        header = {"domain": "messages", "lang": locale, "plural-forms": po.metadata["Plural-Forms"]}
        data = {"domain": "messages", "locale_data": {"messages": {"": header, **messages}}}
        yield base + "-" + handle + ".json", (json.dumps(data, ensure_ascii=False, indent=2) + "\n").encode()


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("action", choices=["pot", "compile", "check"])
    parser.add_argument("--domain", choices=DOMAINS)
    parser.add_argument("--locale", help="WordPress locale for a new translation, e.g. fr_FR")
    parser.add_argument("--packages", type=Path, help="Verify the files in the installation ZIPs")
    args = parser.parse_args()
    if args.locale:
        require(re.fullmatch(r"[a-z]{2,3}(_[a-zA-Z0-9]{2,8})*", args.locale), "Invalid locale")
    for domain in [args.domain] if args.domain else DOMAINS:
        root = ROOT if domain == "kilka" else ROOT / "plugins" / domain
        directory = root / ("translations" if domain == "kilka-exhibitions" else "languages")
        pot = extract(root, domain)
        template = directory / (domain + ".pot")
        if args.action == "pot":
            directory.mkdir(exist_ok=True)
            pot.save(str(template))
            print(f"{template.relative_to(ROOT)}: {len(pot)} entries")
            continue
        saved = polib.pofile(str(template))
        require({key(e): (e.occurrences, e.comment) for e in saved} ==
                {key(e): (e.occurrences, e.comment) for e in pot},
                f"{template} is stale. Run python3 scripts/translations.py pot")
        files = [template]
        locales = (args.locale,) if args.locale else LOCALES + PARTIAL_LOCALES.get(domain, ())
        for locale in locales:
            stem = locale if domain == "kilka" else domain + "-" + locale
            path = directory / (stem + ".po")
            files.append(path)
            for name, content in compile_catalog(path, pot, domain, locale):
                output = directory / name
                if args.action == "compile":
                    output.write_bytes(content)
                else:
                    require(output.read_bytes() == content, f"{output} is stale. Run python3 scripts/translations.py compile")
                files.append(output)
            count = sum(e.translated() for e in polib.pofile(str(path)))
            print(f"{domain} {locale}: {count}/{len(pot)} entries OK")
        if args.packages:
            with ZipFile(args.packages / (domain + ".zip")) as package:
                if not args.locale:
                    included = {name for name in package.namelist()
                                if Path(name).suffix in {".mo", ".po", ".pot"}
                                or (name.endswith(".json") and "/translations/" in name)}
                    expected = {domain + "/" + path.relative_to(root).as_posix() for path in files}
                    require(included == expected, f"{domain}: unexpected or missing catalogs {included ^ expected}")
                for path in files:
                    member = domain + "/" + path.relative_to(root).as_posix()
                    require(package.read(member) == path.read_bytes(), f"Incorrect ZIP member {member}")


if __name__ == "__main__":
    main()
