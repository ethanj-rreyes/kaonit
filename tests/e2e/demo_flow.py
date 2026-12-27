"""Clicks through the demo story in a real browser.
Needs: pip install playwright, and Google Chrome. Run: python3 tests/e2e/demo_flow.py"""
import pathlib, subprocess, sys, time
from playwright.sync_api import sync_playwright

ROOT = pathlib.Path(__file__).resolve().parents[2]
URL = 'http://localhost:8123/'

def run(page):
    text = lambda: page.inner_text('main')
    tab = lambda name: page.click(f'.tabs >> text="{name}"')
    role = lambda name: page.click(f'[data-role={name}]')

    # Opens as a phone app, with tabs at the bottom of the screen
    screen, tabs = page.locator('.app').bounding_box(), page.locator('.tabs').bounding_box()
    assert screen['width'] < 420 and tabs['y'] > screen['y'] + screen['height'] - 90
    page.click('#view')
    assert page.locator('.app').bounding_box()['width'] > 1000
    page.click('#view')

    # Household: private reasons, a missing item, a cheaper swap
    assert 'plate method' not in text()
    page.click('.viewer >> text=Marco')
    assert 'plate method' in text()
    tab('Basket')
    assert 'Not available' in text()
    page.click('text=Use pechay')
    assert 'Not available' not in text()
    page.click('text=/^Save ₱/ >> nth=0')

    # A condition the app must not plan for
    tab('Household')
    page.select_option('#cond-marco', 'lowsugar')
    assert '15 grams' in text()
    page.select_option('#cond-marco', 'diabetes')

    # Consulting is optional: nothing to see until Marco asks, then he gets the reply
    role('dietitian')
    assert 'No open questions' in text()
    role('household'); tab('Ask')
    page.click('text=Does this week look balanced?')
    page.click('.app >> text="Send"')
    role('dietitian')
    assert 'Marco asks' in text()
    page.fill('#reply', 'Yes, your carbs are steady.')
    page.click('text=Send reply')
    page.select_option('#sw-tokwa', 'karot>sayote')
    role('household')
    assert 'your carbs are steady' in text() and 'Ideas to try' in text()
    page.click('text=Try it')
    tab('Basket')
    assert 'instead of karot' in text()
    tab('Ask'); page.click('.viewer >> text=Trisha')
    assert 'your carbs are steady' not in text()

    # Store imports a catalog, and it survives a reload
    role('store')
    page.fill('#csv', 'malunggay,Fresh leaves,100,15,yes\nmystery,x,1,1')
    page.click('text=Add to catalog')
    assert '1 item added' in text() and 'mystery' in text()
    page.reload()
    assert 'Fresh leaves' in text()

    # Nothing scrolls sideways on a phone
    page.click('text=Reset the demo')
    page.set_viewport_size({'width': 390, 'height': 844})
    for name in ('store', 'dietitian', 'household'):
        role(name)
        assert page.evaluate('''document.documentElement.scrollWidth <= innerWidth
            && document.getElementById('scroll').scrollWidth <= document.getElementById('scroll').clientWidth'''), name

server = subprocess.Popen([sys.executable, '-m', 'http.server', '8123', '-d', str(ROOT)], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
time.sleep(1)
try:
    with sync_playwright() as p:
        browser = p.chromium.launch(channel='chrome')
        page = browser.new_page(viewport={'width': 1280, 'height': 860})
        errors = []
        page.on('pageerror', lambda e: errors.append(str(e)))
        page.goto(URL); page.wait_for_selector('h1')
        run(page)
        assert not errors, errors
        browser.close()
    print('demo flow passed')
finally:
    server.kill()
