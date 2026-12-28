from pathlib import Path
from tempfile import TemporaryDirectory
from threading import Thread
from playwright.sync_api import sync_playwright, expect
from server import serve


def run(db):
    server = serve(db, 0)
    Thread(target=server.serve_forever, daemon=True).start()
    return server


with TemporaryDirectory() as folder, sync_playwright() as p:
    db = Path(folder) / "test.sqlite3"
    server = run(db)
    browser = p.chromium.launch(channel="msedge")
    page = browser.new_page()
    page.set_default_timeout(3500)
    errors = []
    page.on("pageerror", lambda error: errors.append(str(error)))
    page.on("console", lambda msg: errors.append(msg.text) if msg.type == "error" else None)
    page.goto(f"http://127.0.0.1:{server.server_port}/")
    click = page.locator
    def fill(name, value):
        page.fill(f'[name={name}]',value)

    def save():
        page.click(".foot .primary")
        expect(click("#panel")).not_to_be_visible()

    def review(w,h):
        page.set_viewport_size(dict(width=w,height=h))
        assert page.evaluate("document.documentElement.scrollWidth <= innerWidth")
        assert page.evaluate("Array.from(document.querySelectorAll('button,article')).every(e=>e.scrollWidth<=e.clientWidth+1)")

    expect(click(".current")).to_be_visible()
    for width in [320,360,390,414,700,768,901,1024,1280,1440]:
        review(width,900)
        if width in (390,1280):
            page.screenshot(path=f"test-{width}.png",full_page=True)
    page.click("#theme")
    page.click("#prev")
    page.click("#next")
    page.click("#today")
    page.click("#list")
    page.click("#calendar")
    page.click("#setup")
    fill("label","Test")
    fill("capital","500000")
    save()
    page.click("#add")
    page.click("#back")
    page.click(".current")
    page.click("#new")
    fill("symbol","TEST")
    fill("lot","0.01")
    fill("entry","100.2")
    fill("ticket","0001")
    fill("reason","Test")
    page.click(".foot .primary")
    expect(click(".position")).to_contain_text("Open")
    page.click("#close")
    expect(click(".current.yellow")).to_be_visible()
    for status,pnl in [('SL','-15000'),('Manual','0'),('TP','20000')]:
        page.click("#list")
        page.click(".position")
        page.select_option("select[name=status]",status)
        fill("pnl",pnl)
        fill("exit","101")
        save()
        expect(click("#summary")).to_contain_text(f"{status} 1")
        page.click("#calendar")
        for width in [320,390,720,1280]:
            review(width,850)
    expect(click(".current.green")).to_contain_text("+4%")
    expect(click("#summary")).to_contain_text("Rp520.000")
    page.click(".current")
    fill("start","400000")
    fill("note","Test")
    save()
    expect(click(".current")).to_contain_text("+5%")
    server.shutdown()
    server.server_close()
    server = run(db)
    page.goto(f"http://127.0.0.1:{server.server_port}/")
    expect(click("#summary")).to_contain_text("Rp420.000")
    page.click("#account")
    expect(click("#panel")).to_contain_text("+4%")
    with page.expect_download():
        page.click("a")
    page.keyboard.press("Escape")
    page.click(".current")
    expect(click("[name=note]")).to_have_value("Test")
    page.click(".position")
    page.click("#delete")
    page.click("#cancel")
    page.click("#delete")
    page.click("#yes")
    expect(click(".empty")).to_be_visible()
    fill("note","x")
    page.click("#close")
    page.click("#yes")
    page.click("#today")
    review(390,844)
    page.click("#theme")
    page.click("#add")
    page.click(".foot .primary")
    assert page.locator("input:invalid").count() > 0
    page.click("#back")
    for day,status,pnl in [("2025-12-31","TP","20000"),("2026-01-01","SL","-10000"),("2026-01-01","Open",None)]:
        page.click("#add")
        fill("date",day)
        fill("symbol","TEST")
        fill("lot","1")
        fill("entry","10")
        page.select_option("select[name=status]",status)
        if pnl:
            fill("pnl",pnl)
        save()
    expect(click(".yellow.cell")).to_contain_text("2 posisi")
    expect(click("#summary")).to_contain_text("−1,92%")
    page.click("#prev")
    expect(click("#month")).to_have_text("Desember 2025")
    page.click("#next")
    page.click(".yellow.cell")
    expect(click(".position")).to_have_count(2)
    page.click("#close")
    page.click("#list")
    page.click(".position:first-child")
    page.click("#back")
    page.click("#calendar")
    page.click("#today")
    assert not errors, errors
    server.shutdown()
    server.server_close()
    browser.close()
    print("OK")
