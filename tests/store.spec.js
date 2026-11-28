const { test, expect } = require('@playwright/test');
const { StorePage } = require('./pages/store.page');
const { CartPage } = require('./pages/cart.page');
const { loadTestData } = require('../src/test-data');

test.describe('store discovery @store', () => {
  test('loads search cases from the selected data source @data-source', async ({ page }) => {
    const cases = await loadTestData({ dataset: 'searchCases' });
    const store = new StorePage(page);
    await store.open();
    for (const { searchTerm, expectedGame } of cases) {
      await store.searchFor(searchTerm);
      await expect(store.gameCard(expectedGame)).toBeVisible();
    }
  });
  test('searches the collection by title @smoke', async ({ page }) => {
    const store = new StorePage(page);
    await store.open();
    await store.searchFor('Shadow');
    await expect(store.gameCard('Shadow Blade')).toBeVisible();
    await expect(store.cards).toHaveCount(1);
  });
  test('filters the collection by genre', async ({ page }) => {
    const store = new StorePage(page);
    await store.open();
    await store.selectGenre('RPG');
    await expect(store.gameCard('Magic Realms')).toBeVisible();
    await expect(store.cards).toHaveCount(1);
  });
  test('combines title search with genre filtering', async ({ page }) => {
    const store = new StorePage(page);
    await store.open();
    await store.selectGenre('Action');
    await store.searchFor('Cyber');
    await expect(store.gameCard('Cyber Pulse')).toBeVisible();
    await expect(store.cards).toHaveCount(1);
  });
  test('adds a game, updates the cart, and shows the total', async ({ page }) => {
    const store = new StorePage(page);
    await store.open();
    await store.addGame('Shadow Blade');
    await expect(page.getByRole('status')).toContainText('Shadow Blade added to cart');
    const cart = new CartPage(page);
    await cart.open();
    await expect(cart.item('Shadow Blade')).toBeVisible();
    await expect(cart.total).toHaveText('Total: $29.99');
  });
  test('opens a game details page', async ({ page }) => {
    await new StorePage(page).open();
    await page.getByRole('link', { name: 'Shadow Blade cover art' }).click();
    await expect(page.getByRole('heading', { name: 'Shadow Blade' })).toBeVisible();
    await page.getByTestId('details-add-to-cart').click();
    await page.getByRole('link', { name: 'Shopping cart' }).click();
    await expect(page.getByRole('heading', { name: 'Shadow Blade' })).toBeVisible();
  });
  test('checks out a cart with an authenticated test account', async ({ page }) => {
    await page.goto('/cart');
    await page.evaluate(() => {
      localStorage.setItem('token', 'test-token');
      localStorage.setItem('gamevault-cart', JSON.stringify([{ Product_Name: 'Shadow Blade', Price: 29.99, Image_Path: '/Game21.jpg', quantity: 1 }]));
    });
    await page.route('**/api/purchase', route => route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ success: true, message: 'Purchase recorded' }) }));
    await page.reload();
    await page.getByRole('button', { name: /proceed to checkout/i }).click();
    await expect(page.getByRole('status')).toContainText('Purchase complete');
    await expect(page.getByText('Your cart is empty')).toBeVisible();
  });
  test('updates quantity and removes a cart item', async ({ page }) => {
    await page.goto('/cart');
    await page.evaluate(() => localStorage.setItem('gamevault-cart', JSON.stringify([{ Product_Name: 'Shadow Blade', Price: 29.99, Image_Path: '/Game21.jpg', quantity: 1 }])));
    await page.reload();
    await page.getByLabel('Quantity for Shadow Blade').fill('2');
    await expect(page.getByText('Total: $59.98')).toBeVisible();
    await page.getByRole('button', { name: 'Remove' }).click();
    await expect(page.getByText('Your cart is empty')).toBeVisible();
  });
  test('validates the newsletter email and confirms subscription', async ({ page }) => {
    await new StorePage(page).open();
    await page.getByLabel('Email address').fill('player@example.com');
    await page.getByRole('button', { name: /join the list/i }).click();
    await expect(page.getByRole('status')).toContainText('You’re on the list');
  });
});
