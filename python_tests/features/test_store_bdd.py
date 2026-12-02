from pytest_bdd import given, parsers, scenarios, then, when
from playwright.sync_api import expect
from pages.store_page import StorePage

scenarios('store.feature')


@given('I am viewing the game store')
def open_store(page):
    StorePage(page).open()


@when(parsers.parse('I search for "{term}"'))
def search_store(page, term):
    StorePage(page).search_for(term)


@then(parsers.parse('I see the game "{game}"'))
def assert_game(page, game):
    expect(StorePage(page).game_card(game)).to_be_visible()
