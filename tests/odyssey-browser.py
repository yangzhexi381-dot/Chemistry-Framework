"""Run with Python Playwright while serving the repository via HTTP."""
import os
from playwright.sync_api import sync_playwright

BASE = os.getenv("CF_URL", "http://127.0.0.1:8100/")
errors = []
with sync_playwright() as p:
    browser = p.chromium.launch(executable_path=os.getenv("CF_CHROME"))
    for w, h in [(390, 844), (1280, 800), (768, 1024), (844, 390)]:
        if os.getenv("CF_WIDTH", str(w)) != str(w):
            continue
        page = browser.new_page(viewport=dict(width=w, height=h), has_touch=True)
        page.on("pageerror", lambda e: errors.append(str(e)))
        page.on("response", lambda r: errors.append(r.url) if r.status >= 400 else None)
        page.set_default_timeout(6000)
        page.goto(BASE + "odyssey.html")
        def click(selector):
            x = page.locator(selector).first
            x.click() if w == 1280 else x.tap()
        def slide(index, key):
            page.locator("#actions input").nth(index).press(key)
        def action(n):
            click(f"#actions button >> nth={n}")
        def show(i):
            click("#map")
            click(f".grid button >> nth={i}")
            page.wait_for_timeout(840)
            assert page.url.endswith(f"#chapter-{i:02}")
            assert page.locator("output").inner_text().strip()
            assert page.evaluate("document.documentElement.scrollWidth <= innerWidth")
            if os.getenv("CF_SHOTS"):
                page.screenshot(path=f"/tmp/view{w}-{i}.png")
            click("#notes")
            assert len(page.locator("article").inner_text()) > 40
            click("form button")
        for i in range(12):
            show(i)
            if i == 3:
                slide(1, "Home")
                slide(1, "End")
                slide(2, "End")
                click("#next")
                assert page.url.endswith("04")
            if i == 5:
                slide(0, "End")
                action(1)
            if i == 6:
                action(1)
                slide(0, "End")
                page.wait_for_timeout(200)
                assert "19.9" in page.inner_text("output")
                action(0)
            if i == 8:
                action(0)
            if i == 10:
                action(2)
                assert page.is_disabled("#next")
                action(1)
                action(2)
                page.wait_for_timeout(1100)
                for _ in range(4):
                    if page.is_enabled("#next"):
                        break
                    action(0)
                    page.wait_for_timeout(100)
                click("#next")
                assert page.url.endswith("11")
        action(0)
        slide(0, "End")
        action(1)
        page.wait_for_timeout(200)
        assert "ΔI" in page.inner_text("output")
        click("#lang")
        assert "Neither is chemistry." in page.inner_text("#hint")
        click("#back")
        click("#reset")
        assert "Viable" in page.inner_text("output")
        print(w, "passed", errors)
        assert not errors, errors
        page.close()
    browser.close()
