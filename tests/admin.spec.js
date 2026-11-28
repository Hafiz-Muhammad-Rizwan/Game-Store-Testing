const { test, expect } = require('@playwright/test');
const { AdminPage } = require('./pages/admin.page');
const { GameModel } = require('./models/game.model');
const products = [GameModel.shadowBlade()];
const reply = (route, payload, status = 200) => route.fulfill({ status, contentType: 'application/json', body: JSON.stringify(payload) });

test.describe('admin catalog and user management @admin', () => {
  test('logs out an administrator and clears the session token', async ({ page }) => {
    await page.route('**/api/products**', route => reply(route, []));
    const admin = new AdminPage(page);
    await admin.open();
    await page.evaluate(() => localStorage.setItem('token', 'test-token'));
    await admin.logout();
    await expect(page).toHaveURL(/\/login$/);
    await expect.poll(() => page.evaluate(() => localStorage.getItem('token'))).toBeNull();
  });
  test('lists and deletes products', async ({ page }) => {
    await page.route('**/api/products**', route => route.request().method() === 'DELETE' ? reply(route, { message: 'Product deleted successfully' }) : reply(route, products));
    await new AdminPage(page).open();
    const admin = new AdminPage(page);
    await expect(admin.text('Shadow Blade')).toBeVisible();
    await admin.button('Delete').click();
    await expect(page.getByRole('status')).toContainText('Product deleted');
  });
  test('adds a product from the admin form', async ({ page }) => {
    await page.route('**/api/addproducts', route => reply(route, { message: 'Product added successfully' }, 201));
    await new AdminPage(page).open('/admin/products/new');
    const admin = new AdminPage(page);
    await admin.field('Product name').fill('Test Adventure');
    await admin.field('Price').fill('12.50');
    await admin.field('Description').fill('A test game description');
    await admin.field('Image path').fill('/Game21.jpg');
    await admin.field('Genre').fill('Adventure');
    await admin.field('Inventory quantity').fill('10');
    await admin.submitForm('Add product');
    await expect(page.getByRole('status')).toContainText('Product added successfully');
  });
  test('loads an existing product into the update selector', async ({ page }) => {
    await page.route('**/api/getproducts', route => reply(route, [{ id: 1, name: 'Shadow Blade' }]));
    await page.route('**/api/updateproducts/1', route => reply(route, { message: 'Product updated successfully' }));
    await new AdminPage(page).open('/admin/products/edit');
    const admin = new AdminPage(page);
    await admin.select('Product').selectOption('1');
    await admin.field('Price').fill('30.00');
    await admin.field('Description').fill('Updated description');
    await admin.field('Image path').fill('/Game21.jpg');
    await admin.field('Genre').fill('Action');
    await admin.field('Inventory quantity').fill('8');
    await admin.submitForm('Update product');
    await expect(page.getByRole('status')).toContainText('Product updated successfully');
  });
  test('lists users without exposing password fields and deletes a user', async ({ page }) => {
    await page.route('**/api/users/**', route => route.request().method() === 'DELETE' ? reply(route, { message: 'User deleted successfully' }) : reply(route, []));
    await page.route('**/api/users', route => reply(route, [{ User_Name: 'Player One', User_Email: 'player@example.test', User_Role: 'User' }]));
    await new AdminPage(page).open('/admin/users');
    await expect(page.getByText('player@example.test')).toBeVisible();
    await new AdminPage(page).button('Delete').click();
    await expect(page.getByRole('status')).toContainText('User deleted');
    await expect(page.getByText('Password')).toHaveCount(0);
  });
  test('updates user role and profile', async ({ page }) => {
    await page.route('**/api/users', route => reply(route, [{ User_Name: 'Player One', User_Email: 'player@example.test', User_Role: 'User' }]));
    await page.route('**/api/users/**', route => reply(route, { message: 'User updated successfully' }));
    await new AdminPage(page).open('/admin/users/edit?email=player%40example.test');
    await page.getByLabel('Select user').selectOption('player@example.test');
    await page.getByLabel('Name').fill('Player Two');
    await page.getByLabel('Role').selectOption('Admin');
    await page.getByRole('button', { name: 'Update user' }).click();
    await expect(page.getByRole('status')).toContainText('User updated');
  });
});

test('filters purchase history @admin', async ({ page }) => {
  await page.route('**/api/Purchase-History*', route => reply(route, [{ Purchase_Date: '2026-01-01', Item_Name: 'Shadow Blade', User_Email: 'player@example.test', Amount: 29.99 }]));
  await new AdminPage(page).open('/admin/purchases');
  await expect(page.getByText('Shadow Blade')).toBeVisible();
  await page.getByLabel('Game title').fill('Shadow');
  await page.getByRole('button', { name: 'Apply filters' }).click();
  await expect(page.getByText('player@example.test')).toBeVisible();
});
