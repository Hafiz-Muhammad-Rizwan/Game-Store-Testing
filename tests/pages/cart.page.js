class CartPage {
  constructor(page) { this.page = page; this.total = page.getByTestId('cart-total'); this.status = page.getByRole('status'); }
  async open() { await this.page.goto('/cart'); }
  item(title) { return this.page.getByRole('heading', { name: title }); }
  async setQuantity(title, quantity) { await this.page.getByLabel(`Quantity for ${title}`).fill(String(quantity)); }
  async removeItem() { await this.page.getByRole('button', { name: 'Remove' }).click(); }
}
module.exports = { CartPage };
