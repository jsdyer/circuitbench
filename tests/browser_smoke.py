"""Exercise Circuit Bench at its project subpath, including print and narrow phones."""
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
import os
from pathlib import Path
import shutil
import tempfile
import threading

from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[1]


class QuietHandler(SimpleHTTPRequestHandler):
    def log_message(self, *args):
        pass


def main():
    screenshots = ROOT / "browser-checks"
    screenshots.mkdir(exist_ok=True)
    with tempfile.TemporaryDirectory() as temporary:
        shutil.copytree(ROOT / "dist", Path(temporary) / "circuitbench")
        server = ThreadingHTTPServer(("127.0.0.1", 0), partial(QuietHandler, directory=temporary))
        threading.Thread(target=server.serve_forever, daemon=True).start()
        try:
            with sync_playwright() as p:
                browser = p.chromium.launch(executable_path=os.environ.get("CHROMIUM_PATH"))
                page = browser.new_page()
                errors = []
                page.on("pageerror", lambda error: errors.append(str(error)))
                # The shared metrics script belongs to the parent site.
                page.route("**/assets/tool-metrics.js", lambda route: route.fulfill(body="", content_type="text/javascript"))
                page.add_init_script("window.print = () => window.printRequested = true")
                url = f"http://127.0.0.1:{server.server_port}/circuitbench/"
                for width in (1280, 390, 320):
                    page.set_viewport_size({"width": width, "height": 844})
                    page.goto(url)
                    get = page.locator
                    assert get("#answer").inner_text() == "330 Ω"
                    assert get("#supply").bounding_box()["y"] < 844
                    assert get("#answer").bounding_box()["y"] < 844
                    assert "orange · orange · brown · gold" in get("#band-text").inner_text()
                    assert get("#led").is_visible() and not get("#divider").is_visible()
                    assert page.evaluate("document.documentElement.scrollWidth <= window.innerWidth")
                    page.screenshot(path=str(screenshots / f"led-{width}.png"), full_page=True)
                    get("#choice").select_option(label="1 kΩ")
                    assert get("#answer").inner_text() == "1 kΩ"
                    assert "3.00 mA" in get("#stats").inner_text()
                    get("#supply").fill("3.3")
                    assert get("#answer").inner_text() == "150 Ω"
                    get("#low").fill("2.1")
                    assert "cannot exceed" in get("#error").inner_text()
                    assert get("#print").is_disabled() and get("#sheet").is_hidden()
                    get("#reset").click()
                    get("#supply").fill("6")
                    assert get("#diagram").is_hidden()
                    assert get("#supply").get_attribute("aria-invalid") == "true"
                    get("#example").select_option(label="Low current")
                    assert get("#answer").inner_text() == "1.8 kΩ"
                    get("#tab-divider").click()
                    assert get("#answer").inner_text() == "2.50 V"
                    assert get("#parallel").is_hidden()
                    get("#load").fill("10")
                    assert get("#answer").inner_text() == "1.67 V"
                    assert get("#parallel").is_visible()
                    assert "33.33 %" in get("#stats").inner_text()
                    assert page.evaluate("document.documentElement.scrollWidth <= window.innerWidth")
                    page.screenshot(path=str(screenshots / f"divider-{width}.png"), full_page=True)
                    get("#tab-rc").click()
                    assert get("#answer").inner_text() == "2.30 s"
                    assert get("#graph").is_visible()
                    start = float(get("#point").get_attribute("cx"))
                    get("#target").fill("50")
                    assert float(get("#point").get_attribute("cx")) < start
                    assert get("#answer").inner_text() == "693.15 ms"
                    assert page.evaluate("document.documentElement.scrollWidth <= window.innerWidth")
                    page.screenshot(path=str(screenshots / f"rc-{width}.png"), full_page=True)
                    get("#print").click()
                    assert page.evaluate("window.printRequested")
                    page.emulate_media(media="print")
                    assert get("#print").is_hidden() and get(".record").is_visible()
                    assert "50/100" in get("#math").inner_text()
                    page.emulate_media(media="screen")
                    get("#tab-divider").click()
                    assert get("#load").input_value() == "10"
                    get("#load").fill("")
                    assert get("#answer").inner_text() == "2.50 V"
                    get("#tab-led").click()
                    assert get("#answer").inner_text() == "1.8 kΩ"
                    assert page.evaluate("!localStorage.length && !sessionStorage.length")
                    assert page.url == url
                    assert get('a[href*="puzzlepress"]').get_attribute("href").endswith("#theme=circuits&seed=1997")
                assert not errors, errors
                browser.close()
            print("Browser checks passed at 1280, 390 and 320 px for all three circuits and print.")
        finally:
            server.shutdown()


if __name__ == "__main__":
    main()
