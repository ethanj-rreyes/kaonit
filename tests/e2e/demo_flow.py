"""Walks the whole demo in a browser: setup, friend code, meals, shop, basket, dietitian and grocer.
Run: python3 -m http.server 8000 & python3 tests/e2e/demo_flow.py [url] [screenshot folder]"""
import sys
from playwright.sync_api import sync_playwright, expect

URL = sys.argv[1] if len(sys.argv) > 1 else 'http://localhost:8000/index.html'
SHOTS = sys.argv[2] if len(sys.argv) > 2 else None

with sync_playwright() as p:
    page = p.chromium.launch().new_context(viewport={'width': 400, 'height': 860}, reduced_motion='reduce').new_page()
    errors = []
    page.on('pageerror', lambda e: errors.append(str(e)))
    page.on('console', lambda m: errors.append(m.text) if m.type == 'error' else None)
    do = lambda name, **k: page.click(f'[data-do={name}]' + ''.join(f'[data-{a}="{v}"]' for a, v in k.items()))
    see = lambda text: expect(page.locator('#app')).to_contain_text(text)
    tab = lambda t: page.click(f'#tabs [data-tab={t}]')
    pick = lambda i: page.click(f'label:has(#{i})')
    def shot(name):
        if SHOTS: page.screenshot(path=f'{SHOTS}/{name}.png')
        assert page.evaluate('document.documentElement.scrollWidth <= innerWidth && document.querySelector("#main").scrollWidth <= document.querySelector("#main").clientWidth'), f'{name} scrolls sideways'

    page.goto(URL)

    # A new profile: errors first, then a friend code
    do('role', role='home'); do('newprofile'); page.click('#setup .btn'); see('Enter your name')
    page.fill('#name', 'Ana'); page.press('#name', 'Enter'); see('What you like to eat')
    pick('goal-veg'); pick('allergies-egg'); pick('avoid-pork'); shot('setup-food'); page.click('#setup .btn')
    pick('condition-diabetes'); pick('medicine-yes'); see('Your plans keep one cup of rice'); pick('condition-gerd'); pick('triggers-tomato'); shot('setup-health'); page.click('#setup .btn')
    pick('time-45'); see('What can you cook with?'); pick('kitchen-stove'); page.click('#setup .btn'); see('Choose at least one'); pick('kitchen-stove'); shot('setup-day'); page.click('#setup .btn'); page.fill('#budget', '10'); page.click('#setup .btn'); see('at least ₱50')
    page.fill('#budget', '900'); page.click('#setup .btn'); page.fill('#code', 'koi-999'); page.click('#setup .btn'); see('can’t find that code')
    page.fill('#code', 'koi-482'); shot('setup-share'); page.click('#setup .btn'); see('What are you cooking, Ana?')
    assert page.locator('.track [data-id=adobo]').count() == 0, 'egg dish shown to someone with an egg allergy'

    # Trisha accepts, and they share a basket
    tab('you'); do('switch'); do('signin', id='trisha'); expect(page.locator('#tabs .n')).to_have_text('1')
    tab('you'); see('Ana wants to share your basket'); shot('join'); page.click('[data-do=join][data-yes]'); see('Marco and Ana')

    # Marco fixes his plate and adds the meal
    do('switch'); do('signin', id='marco'); shot('meals')
    page.click('.track [data-id=tinola]'); see('Pinggang Pinoy suggests half'); shot('meal-before'); do('addveg'); see('added to each serving')
    expect(page.locator('.why .watch')).to_have_count(0); shot('meal-after')
    page.click('[data-do=sheet]'); see('How to cook it'); shot('steps'); page.keyboard.press('Escape')
    do('addmeal'); see('See your basket')

    # Plan the week
    do('back'); shot('meals-plan'); do('plan'); see('5 meals, picked for you'); see('Diabetes'); shot('plan'); page.screenshot() ; page.locator('[data-do=swap]').first.click(); page.locator('.pl .go').first.click(); see('Your plan'); do('back'); see('picked for you')
    page.click('[data-do=plan][data-v="3"]'); see('3 meals, picked for you')
    page.locator('.ard').scroll_into_view_if_needed(); shot('plan-why'); tab('meals')

    # What Marco has been eating
    tab('you'); see('4 meals you logged'); see('What stands out'); see('4 of 7'); do('had', v='fruit'); see('5 of 7'); shot('you-eaten'); tab('meals'); page.click('.track [data-id=tinola]'); do('ate'); tab('you'); see('5 meals you logged'); page.click('.sec summary'); do('forget'); see('4 meals you logged'); tab('meals')

    # Filters
    do('back') if page.locator('[data-do=back]').count() else None; do('cuisine', v='Mexican'); see('2 meals'); do('cuisine', v='All'); do('chip', v='quick'); shot('filters')
    page.fill('#mq', 'zzz'); see('No meals match'); do('clearmeals')

    # Own recipe
    do('newrecipe'); page.click('#recipe .btn'); see('Give your recipe a name'); page.fill('#rn', 'Lola’s <i>bowl</i>'); page.fill('#rt', '15')
    for f in ('salmon', 'broccoli', 'rice'): page.select_option('#ra', f)
    shot('own-recipe'); page.click('#recipe .btn'); see('Lola’s <i>bowl</i>'); do('editrecipe'); do('delrecipe'); do('delrecipe')

    # Shop
    tab('shop'); see('Where are you shopping?'); see('₱217.18'); shot('which-shop'); do('pickshop', id='grocer'); see('Kanto Grocer'); do('changeshop'); shot('change-shop'); do('pickshop', id='ref'); see('Metro Manila market'); shot('shop'); page.select_option('#s-sort', 'protein'); shot('shop-sorted'); page.select_option('#s-sort', '')
    page.fill('#q', 'milk'); page.click('#results [data-do=item][data-id=m1]'); see('Open Food Facts'); shot('product'); page.click('.pane [data-do=plus][data-id=m1]')
    expect(page.locator('.pane .tag.on').first).to_be_visible(); page.keyboard.press('Escape')
    page.fill('#q', ''); do('aisle', v='Fruit'); page.click('.prod [data-do=plus][data-id=banana]')

    # Basket: tick, compare, change store
    tab('basket'); see('Chicken breast'); do('got', id='breast'); shot('basket'); do('store', id='grocer'); see('Meal deals'); shot('basket-store')

    # Marco asks, sharing his health this time
    tab('ask'); page.click('#ask .btn'); see('Write your question'); page.fill('#at', 'Is this plate right for me?'); pick('share-health'); shot('ask'); page.click('#ask .btn'); see('Waiting for a reply')

    # Trisha cannot see any of it
    tab('you'); do('switch'); do('signin', id='trisha')
    for t in ('meals', 'basket', 'ask', 'you'):
        tab(t); assert 'iabet' not in page.inner_text('#main').replace('What', ''), f'condition leaked on {t}'

    # Paolo is 13 to 17: no calories, and a guardian has to know
    tab('you'); do('switch'); do('signin', id='paolo'); page.click('.track [data-do=meal] >> nth=0'); page.click('[data-do=sheet]'); assert 'kcal' not in page.inner_text('.pane'); page.keyboard.press('Escape')
    tab('ask'); page.fill('#at', 'Hi'); page.click('#ask .btn'); see('Tell a parent or guardian first')

    tab('you'); see('What you’ve been eating'); assert 'Energy' not in page.inner_text('#main'), 'teen sees calories'

    # The dietitian answers and suggests a meal
    tab('you'); do('switch'); do('back'); page.set_viewport_size({'width': 1280, 'height': 800}); do('role', role='diet'); see('Marco asks'); see('Diabetes')
    page.fill('#rfound', 'Low vegetable intake, from few vegetables at meals.'); page.fill('#rwatch', 'Vegetables at each meal'); page.select_option('#ragain', '2'); page.fill('#rtext', 'Good plate. Try ratatouille for more vegetables.'); page.select_option('#ridea', 'ratatouille'); shot('dietitian'); page.click('#reply .btn'); see('Answered')

    # The grocer changes a price, uploads a list and checks demand
    do('switch'); do('role', role='store'); page.fill('#price-okra', '31'); page.press('#price-okra', 'Tab'); page.click('#csv .btn'); see('2 products updated'); shot('grocer')
    do('dtab', v='demand'); see('Chicken breast'); assert 'Marco' not in page.inner_text('#main'); shot('demand'); do('dtab', v='deals'); shot('deals')

    # It all survives a reload, and Marco sees the reply
    page.reload(); see('Meal deals'); do('switch'); page.set_viewport_size({'width': 360, 'height': 720}); do('role', role='home'); do('signin', id='marco')
    tab('shop'); do('pickshop', id='grocer'); page.fill('#q', 'mega'); see('Mega sardines'); tab('ask'); see('Try ratatouille'); see('In 2 weeks'); shot('reply'); do('idea'); see('Chicken ratatouille')
    tab('you'); do('switch'); do('back'); shot('start')
    assert not errors, errors
    print('demo flow passed')
