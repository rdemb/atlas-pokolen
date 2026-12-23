"""Sprawdza kopię strony pod adresem GitHub Pages w pustym profilu Chromium.

Playwright dostarcza pliki z docs bez połączenia z GitHubem i serwerem gry.
"""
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
            test_parcels(page)
            test_gallery(page)
            if errors:
                raise AssertionError("\n".join(errors))
        finally:
            browser.close()
    print("Menu, odnośniki do gry, przesyłki i galeria działają.")
