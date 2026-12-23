"""Sprawdza kopię strony pod adresem GitHub Pages w pustym profilu Chromium.

Playwright dostarcza pliki z docs bez połączenia z GitHubem i serwerem gry.
"""
import json
from pathlib import Path
import os
from urllib.parse import unquote, urlsplit

from playwright.sync_api import expect, sync_playwright


DOCS = Path(__file__).resolve().parents[1] / "docs"
ORIGIN = "https://rdemb.github.io/atlas-pokolen/"
SECTIONS = ["prolog", "rozdzial", "miasto", "ludzie", "razem", "info", "pobieranie"]


def local_file(route):
    url = route.request.url
    if not url.startswith(ORIGIN):
        route.abort()
        return
    relative = unquote(urlsplit(url).path.removeprefix("/atlas-pokolen/"))
    path = (DOCS / (relative or "index.html")).resolve()
    if not path.is_relative_to(DOCS) or not path.is_file():
        route.fulfill(status=404, body="Brak pliku")
        return
    route.fulfill(path=path)


def navigate(page, section):
    menu = page.locator("#menu")
    if menu.is_visible():
        menu.click()
    link = page.locator("#zak-" + section)
    link.click()
    expect(link).to_have_attribute("aria-current", "location")
    expect(menu).to_have_attribute("aria-expanded", "false")
    expect(page.locator(".chapter:visible")).to_have_attribute("id", section)
    if page.evaluate("document.documentElement.scrollWidth > innerWidth"):
        raise AssertionError(f"Zbyt szeroka sekcja {section} przy {page.viewport_size}")


def test_navigation(page):
    page.goto(ORIGIN)
    expect(page.locator("#otwarcie")).to_be_hidden()
    page.evaluate("document.fonts.ready")
    for width, height in [(320, 640), (390, 844), (844, 390), (980, 800), (981, 760), (1440, 860)]:
        page.set_viewport_size({"width": width, "height": height})
        page.wait_for_function('document.querySelector("#menu").hidden === (innerWidth > 980)')
        for section in SECTIONS:
            navigate(page, section)
        expect(page.locator("[data-pack] .pack-controls a")).to_have_count(2)
        expect(page.locator(".hero .primary")).to_have_attribute("href", "gra/")

    page.locator("#zak-info").focus()
    page.keyboard.press("End")
    expect(page.locator("#zak-pobieranie")).to_be_focused()
    page.keyboard.press("ArrowRight")
    expect(page.locator("#zak-prolog")).to_be_focused()
    navigate(page, "razem")
    page.locator("#razem summary").click()
    page.locator('a[href="#prywatnosc"]').click()
    expect(page.locator("#prywatnosc[open]")).to_be_visible()
    page.go_back()
    expect(page.locator("#razem")).to_be_visible()
    page.goto(ORIGIN + "#kopia")
    expect(page.locator("#kopia[open]")).to_be_visible()
    expect(page.locator("#pobierz")).to_be_disabled()


def test_walk_backup(page):
    page.goto(ORIGIN + "#kopia")
    key = "atlas-pokolen.mirsk.spacer."
    old = dict(format="mirsk-spacer-1", rev=7, slot=1, x=1, z=2, pitch=0, yaw=0,
               sky=5, cloth=1, wet=0, frost=0, chosen=35, seen=[0, 35],
               story=False, distance=128, answers=[], delivered=-1)
    latest = dict(old, rev=8, chosen=38, seen=list(range(39)), sky=7,
                  x=-1893.29, z=3730.16, krobica=4, stamina=0.32,
                  answers=[1, 0, 0, 1], delivered=1, meal=2)
    for suffix, data in [("1.0", old), ("1.1", latest)]:
        page.evaluate("([k,v])=>localStorage.setItem(k,JSON.stringify(v))", [key + suffix, data])
    profile = page.locator("#miejsce")
    status = page.locator("#zapisInfo")
    profile.select_option("2")
    profile.select_option("1")
    expect(status).to_contain_text("39/39")
    expect(page.locator("#wczytaj")).to_be_disabled()
    with page.expect_download() as downloaded:
        page.locator("#pobierz").click()
    exported = json.loads(downloaded.value.path().read_bytes())
    assert all(exported[k] == v for k, v in latest.items())

    def restore(slot, record):
        profile.select_option(str(slot))
        with page.expect_file_chooser() as picker:
            page.locator("#wczytaj").click()
        picker.value.set_files(dict(name="spacer.json", mimeType="application/json",
                                    buffer=json.dumps(record).encode()))

    for invalid in [dict(old, sky=8), dict(old, chosen=39), dict(old, seen=[39]),
                    dict(latest, z=3851), dict(latest, x=-2101), dict(latest, x=-1549),
                    dict(latest, krobica=6), dict(latest, krobica=-1), dict(latest, krobica=2.5),
                    dict(latest, stamina=-0.1), dict(latest, stamina=1.01),
                    dict(latest, meal=3), dict(old, meal=1),
                    dict(old, seen=[36, 36]), dict(old, sky=-1)]:
        restore(2, invalid)
        expect(status).to_contain_text("Nieprawidłowa kopia")
        assert page.evaluate("k=>localStorage.getItem(k)", key + "2.0") is None
    for slot, data in [(2, exported), (3, dict(old, sky=6, chosen=37, seen=[36, 37])), (4, old)]:
        restore(slot, data)
        expect(status).to_contain_text(f"Wczytano spacer na miejsce {slot}")
        restored = page.evaluate("k=>JSON.parse(localStorage.getItem(k))", key + str(slot) + ".0")
        assert all(restored[k] == v for k,v in dict(data, slot=slot, rev=1).items())
        if "krobica" not in data:
            assert (restored["krobica"], restored["stamina"], restored["meal"]) == (0, 1, 0)
        expect(page.locator("#wczytaj")).to_be_disabled()


def test_parcels(page):
    navigate(page, "rozdzial")
    for good in range(3):
        page.locator(f'[data-good="{good}"]').click()
        for seal in range(6):
            page.locator(f'[data-seal="{seal}"]').click()
            expect(page.locator("#send")).to_have_attribute("href", f"gra/?paczka={3 * seal + good}")


def test_gallery(page):
    page.goto(ORIGIN + "porownanie.html?widok=domy#fasady")
    expect(page.locator("#house option")).to_have_count(42)
    expect(page.locator("#plan rect")).to_have_count(42)
    count = 0
    for group in page.locator("#grupy button").all():
        group.click()
        for view in page.locator("#choices button:visible").all():
            view.click()
            page.wait_for_function(
                'document.querySelector("#before").naturalWidth > 0 && '
                'document.querySelector("#after").naturalWidth > 0'
            )
            count += 1
    if count != 49:
        raise AssertionError(f"Oczekiwano 49 par kadrów. Liczba wyświetlonych par — {count}")


if __name__ == "__main__":
    with sync_playwright() as pw:
        browser = pw.chromium.launch(executable_path=os.getenv("ATLAS_CHROMIUM"))
        try:
            page = browser.new_page(reduced_motion="reduce", service_workers="block")
            page.set_default_timeout(5000)
            page.route("**/*", local_file)
            errors = []
            page.on("pageerror", lambda error: errors.append(str(error)))
            page.on("response", lambda r: errors.append(r.url) if r.status >= 400 else None)
            test_navigation(page)
            test_walk_backup(page)
            test_parcels(page)
            test_gallery(page)
            if errors:
                raise AssertionError("\n".join(errors))
        finally:
            browser.close()
    print("Menu, kopie spaceru, odnośniki do gry, przesyłki i galeria działają.")
