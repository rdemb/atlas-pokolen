"""Lokalny test statycznej strony i wydania gry, bez dostępu do sieci."""
import argparse
import hashlib
from html.parser import HTMLParser
import json
from pathlib import Path
import re
from urllib.parse import unquote, urlsplit

ROOT = Path(__file__).resolve().parents[1]
DOCS = ROOT / "docs"
GAME = DOCS / "gra"
links = []
anchors = {}
headings = {}
errors = []


class Page(HTMLParser):
    def __init__(self, path):
        super().__init__()
        self.path = path
        anchors[path] = set()

    def handle_starttag(self, tag, attrs):
        values = dict(attrs)
        ident = values.get("id")
        if ident:
            if ident in anchors[self.path]:
                errors.append(f"{self.path.name} — powtórzone id {ident}")
            anchors[self.path].add(ident)
        for key in ("src", "href", "poster", "data-src"):
            if values.get(key):
                links.append((self.path, values[key]))
        for key in ("aria-controls", "aria-labelledby", "aria-describedby", "for"):
            for name in values.get(key, "").split():
                links.append((self.path, "#" + name))


def check_links():
    for path in DOCS.rglob("*.html"):
        parser = Page(path)
        parser.feed(path.read_text(encoding="utf-8"))
        parser.close()
    for path in [*ROOT.glob("*.md"), *ROOT.glob("poradnik/*.md"), ROOT / "serwer/README.md"]:
        markdown = path.read_text(encoding="utf-8")
        headings[path] = {
            re.sub(r"[^\w -]", "", title.lower()).replace(" ", "-")
            for title in re.findall(r"^#+ (.+)$", markdown, re.MULTILINE)
        }
        for href in re.findall(r'\]\(([^)\s]+)\)', markdown):
            links.append((path, href))
    for src, href in links:
        url = urlsplit(href)
        if href.startswith("https://rdemb.github.io/atlas-pokolen/"):
            target = (DOCS / unquote(url.path.removeprefix("/atlas-pokolen/"))).resolve()
        elif url.scheme or url.netloc:
            continue
        else:
            target = (src.parent / unquote(url.path)).resolve() if url.path else src
        if not target.is_relative_to(ROOT) or not target.exists():
            errors.append(f"{src.name} — brak ścieżki {href}")
            continue
        if target.is_dir() and target.is_relative_to(DOCS):
            target = target / "index.html"
            if not target.is_file():
                errors.append(f"{src.name} — brak strony startowej {href}")
        names = headings.get(target) if target.suffix == ".md" else anchors.get(target)
        if names is not None and url.fragment and unquote(url.fragment) not in names:
            errors.append(f"{src.name} — brak kotwicy {href}")


def check_game(full):
    manifest = json.loads((GAME / "paczka.json").read_text(encoding="utf-8"))
    worker = (GAME / "offline.js").read_text(encoding="utf-8")
    engine = re.search(r"const ENGINE='([a-f0-9]{64})'", worker)
    if not engine or "const PACK='" + manifest["sha256"] + "'" not in worker:
        errors.append("Manifest nie odpowiada wydaniu offline")
        return
    total = 0
    digest = hashlib.sha256()
    for name, size, sha in manifest["parts"]:
        if not re.fullmatch(r"[a-f0-9]{64}", sha) or name != f"mirsk-{sha[:20]}.bin":
            errors.append(f"Błędna nazwa fragmentu {name}")
            continue
        path = GAME / name
        if not path.is_file() or path.stat().st_size != size:
            errors.append(f"Brak lub błędny rozmiar {name}")
            continue
        total += size
        if full:
            data = path.read_bytes()
            digest.update(data)
            if hashlib.sha256(data).hexdigest() != sha:
                errors.append(f"Błędna suma {name}")
    if total != manifest["total"] or (full and digest.hexdigest() != manifest["sha256"]):
        errors.append("Niekompletne dane miasta")
    wasm = GAME / "index.wasm"
    if not wasm.is_file() or wasm.stat().st_size != manifest["wasm"]:
        errors.append("Brak lub błędny rozmiar silnika")
    elif full and hashlib.sha256(wasm.read_bytes()).hexdigest() != engine[1]:
        errors.append("Błędna suma silnika")
    print(f'Strony HTML — {len(anchors)}. Odnośniki i powiązania — {len(links)}. Fragmenty gry — {len(manifest["parts"])}.')


if __name__ == "__main__":
    args = argparse.ArgumentParser(description=__doc__)
    args.add_argument("--pelna", action="store_true", help="Sprawdź też sumy SHA-256.")
    check_links()
    check_game(args.parse_args().pelna)
    if errors:
        raise SystemExit("\n".join(errors))
    print("OK")
