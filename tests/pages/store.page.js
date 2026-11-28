const { expect } = require('@playwright/test');

class StorePage {
  constructor(page) { this.page = page; this.search = page.getByRole('searchbox', { name: 'Search games' }); this.cards = page.locator('.game-card'); }
  async open() {
    // Store UI tests use the app's built-in seed catalog; never proxy to a
    // developer's API/MySQL server from this browser-only suite.
    await this.page.route('**/api/products', route => route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: '[]',
    }));
    await this.page.goto('/');
  }
  async searchFor(term) { await this.search.fill(term); }
  async selectGenre(genre) { const button = this.page.getByRole('button', { name: new RegExp(`^${genre}`) }); await button.click(); await expect(button).toHaveClass(/selected/); }
  async addGame(title) { await this.page.getByRole('button', { name: `Add ${title} to cart` }).click(); }
  gameCard(title) { return this.page.locator('.game-card').filter({ has: this.page.getByRole('heading', { name: title }) }); }
}
module.exports = { StorePage };
