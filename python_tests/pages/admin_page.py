from playwright.sync_api import Page


class AdminPage:
    def __init__(self, page: Page):
        self.page = page
        self.status = page.get_by_role('status')

    def open(self, path='/admin'):
        self.page.goto(path)

    def field(self, label): return self.page.get_by_label(label)
    def button(self, name): return self.page.get_by_role('button', name=name)
    def text(self, value): return self.page.get_by_text(value)
    def submit(self, name): self.button(name).click()
