from playwright.sync_api import Page


class AccountPage:
    def __init__(self, page: Page):
        self.page = page
        self.status = page.get_by_role('status')

    def open(self, path='/login'):
        self.page.goto(path)

    def fill_login(self, email, password):
        self.page.get_by_label('Email address').fill(email)
        self.page.get_by_label('Password').fill(password)

    def submit_login(self):
        self.page.get_by_role('button', name=__import__('re').compile('sign in', __import__('re').I)).click()

    def fill_signup(self, name, email, password):
        self.page.get_by_label('Player name').fill(name)
        self.page.get_by_label('Email address').fill(email)
        self.page.get_by_label('Password').fill(password)

    def fill_recovery_email(self, email):
        self.page.get_by_label('Email address').fill(email)

    def fill_otp(self, value):
        self.page.get_by_label('6-digit verification code').fill(value)
