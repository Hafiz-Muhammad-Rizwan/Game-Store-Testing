import json
import os
from pathlib import Path

import pytest
from playwright.sync_api import expect

from pages.store_page import StorePage


def search_data():
    source = os.getenv('TEST_DATA_SOURCE', 'json').lower()
    if source == 'json':
        return json.loads(Path(os.getenv('TEST_DATA_JSON', 'test-data/store-search.json')).read_text(encoding='utf8'))['searchCases']
    if source in ('mysql', 'db', 'database'):
        import mysql.connector
        conn = mysql.connector.connect(host=os.getenv('DB_HOST'), port=int(os.getenv('DB_PORT', '3306')), user=os.getenv('DB_USER'), password=os.getenv('DB_PASSWORD'), database=os.getenv('DB_NAME', 'Testing'))
        try:
            cursor = conn.cursor(dictionary=True)
            query = os.getenv('TEST_DATA_QUERY', 'SELECT search_term AS searchTerm, expected_game AS expectedGame FROM TestSearchCases WHERE enabled = 1')
            if not query.lstrip().lower().startswith('select '):
                raise ValueError('Test data SQL must be a read-only SELECT query.')
            cursor.execute(query)
            return cursor.fetchall()
        finally:
            conn.close()
    if source == 'excel':
        from openpyxl import load_workbook
        workbook = load_workbook(os.environ['TEST_DATA_EXCEL'], read_only=True, data_only=True)
        sheet = workbook[os.getenv('TEST_DATA_SHEET', 'SearchCases')]
        rows = list(sheet.values)
        return [dict(zip(rows[0], row)) for row in rows[1:] if row and row[0] is not None]
    if source == 'redis':
        import redis
        raw = redis.from_url(os.environ['REDIS_URL']).get(os.getenv('TEST_DATA_REDIS_KEY', 'gamestore:test:searchCases'))
        return json.loads(raw) if raw else []
    raise ValueError(f'Unsupported TEST_DATA_SOURCE: {source}')


@pytest.mark.store
@pytest.mark.parametrize('case', search_data())
def test_search_using_selected_data_source(page, case):
    store = StorePage(page)
    store.open()
    store.search_for(case['searchTerm'])
    expect(store.game_card(case['expectedGame'])).to_be_visible()


@pytest.mark.store
@pytest.mark.smoke
def test_search_shadow(page):
    store = StorePage(page)
    store.open()
    store.search_for('Shadow')
    expect(store.game_card('Shadow Blade')).to_be_visible()
    expect(store.cards).to_have_count(1)


@pytest.mark.store
def test_filter_genre(page):
    store = StorePage(page)
    store.open()
    store.select_genre('RPG')
    expect(store.game_card('Magic Realms')).to_be_visible()
    expect(store.cards).to_have_count(1)


@pytest.mark.store
def test_search_with_genre_filter(page):
    store = StorePage(page); store.open(); store.select_genre('Action'); store.search_for('Cyber')
    expect(store.game_card('Cyber Pulse')).to_be_visible(); expect(store.cards).to_have_count(1)


@pytest.mark.store
def test_add_game_to_cart(page):
    store = StorePage(page); store.open(); store.add_game('Shadow Blade')
    expect(page.get_by_role('status')).to_contain_text('Shadow Blade added to cart')
    page.goto('/cart')
    expect(page.get_by_role('heading', name='Shadow Blade')).to_be_visible()
    expect(page.get_by_test_id('cart-total')).to_have_text('Total: $29.99')


@pytest.mark.store
def test_game_details_and_cart(page):
    StorePage(page).open(); page.get_by_role('link', name='Shadow Blade cover art').click()
    expect(page.get_by_role('heading', name='Shadow Blade')).to_be_visible()
    page.get_by_test_id('details-add-to-cart').click(); page.get_by_role('link', name='Shopping cart').click()
    expect(page.get_by_role('heading', name='Shadow Blade')).to_be_visible()


@pytest.mark.store
def test_checkout_mock(page):
    page.goto('/cart')
    page.evaluate("""() => { localStorage.setItem('token','test-token'); localStorage.setItem('gamevault-cart', JSON.stringify([{Product_Name:'Shadow Blade',Price:29.99,Image_Path:'/Game21.jpg',quantity:1}])); }""")
    page.route('**/api/purchase', lambda route: route.fulfill(status=200, content_type='application/json', body=json.dumps({'success':True,'message':'Purchase recorded'})))
    page.reload(); page.get_by_role('button', name=__import__('re').compile('proceed to checkout', __import__('re').I)).click()
    expect(page.get_by_role('status')).to_contain_text('Purchase complete')
    expect(page.get_by_text('Your cart is empty')).to_be_visible()


@pytest.mark.store
def test_cart_quantity_and_remove(page):
    page.goto('/cart'); page.evaluate("""() => localStorage.setItem('gamevault-cart', JSON.stringify([{Product_Name:'Shadow Blade',Price:29.99,Image_Path:'/Game21.jpg',quantity:1}]))"""); page.reload()
    page.get_by_label('Quantity for Shadow Blade').fill('2'); expect(page.get_by_text('Total: $59.98')).to_be_visible()
    page.get_by_role('button', name='Remove').click(); expect(page.get_by_text('Your cart is empty')).to_be_visible()


@pytest.mark.store
def test_newsletter_signup(page):
    StorePage(page).open(); page.get_by_label('Email address').fill('player@example.com')
    page.get_by_role('button', name=__import__('re').compile('join the list', __import__('re').I)).click()
    expect(page.get_by_role('status')).to_contain_text('You’re on the list')
