from playwright.sync_api import Page, expect


class StorePage:
    def __init__(self, page: Page):
        self.page = page
        self.search = page.get_by_role('searchbox', name='Search games')
        self.cards = page.locator('.game-card')

    def open(self):
        self.page.route('**/api/products', lambda route: route.fulfill(status=200, content_type='application/json', body='[]'))
        self.page.goto('/')

    def search_for(self, term: str):
        self.search.fill(term)

    def game_card(self, title: str):
        return self.cards.filter(has=self.page.get_by_role('heading', name=title))

    def select_genre(self, genre: str):
        button = self.page.get_by_role('button', name=__import__('re').compile(f'^{genre}'))
        button.click()
        expect(button).to_have_class(__import__('re').compile('selected'))

    def add_game(self, title: str):
        self.page.get_by_role('button', name=f'Add {title} to cart').click()
