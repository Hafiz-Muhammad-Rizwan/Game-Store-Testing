class AccountPage {
  constructor(page) { this.page = page; this.status = page.getByRole('status'); }
  async open(path = '/login') { await this.page.goto(path); }
  async fillLogin(email, password) { await this.page.getByLabel('Email address').fill(email); await this.page.getByLabel('Password').fill(password); }
  async fillSignup(name, email, password) { await this.page.getByLabel('Player name').fill(name); await this.page.getByLabel('Email address').fill(email); await this.page.getByLabel('Password').fill(password); }
  async submitLogin() { await this.page.getByRole('button', { name: /sign in/i }).click(); }
  async fillRecoveryEmail(email) { await this.page.getByLabel('Email address').fill(email); }
  async submitContinue() { await this.page.getByRole('button', { name: /continue/i }).click(); }
  async fillOtp(code) { await this.page.getByLabel('6-digit verification code').fill(code); }
  emailField() { return this.page.getByLabel('Email address'); }
}
module.exports = { AccountPage };
