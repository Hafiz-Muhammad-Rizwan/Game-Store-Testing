class AdminPage {
  constructor(page) { this.page = page; this.status = page.getByRole('status'); }
  async open(path = '/admin') { await this.page.goto(path); }
  async logout() { await this.page.getByRole('button', { name: 'Log out' }).click(); }
  async submitForm(name) { await this.page.getByRole('button', { name }).click(); }
  field(label) { return this.page.getByLabel(label); }
  button(name) { return this.page.getByRole('button', { name }); }
  text(value) { return this.page.getByText(value); }
  select(label) { return this.page.getByLabel(label, { exact: true }); }
}
module.exports = { AdminPage };
