const { test, expect } = require('@playwright/test');
const { AccountPage } = require('./pages/account.page');
const { AdminPage } = require('./pages/admin.page');
const { AccountModel } = require('./models/account.model');
const ok = (route, payload, status = 200) => route.fulfill({ status, contentType: 'application/json', body: JSON.stringify(payload) });

test.describe('account and recovery @account', () => {
  test('signs in and routes an administrator to the dashboard', async ({ page }) => {
    await page.route('**/api/login', route => ok(route, { success: true, token: 'test-token', username: 'Admin', role: 'Admin' }));
    await page.route('**/api/products**', route => ok(route, []));
    const account = new AccountPage(page);
    const admin = AccountModel.admin();
    await account.open();
    await account.fillLogin(admin.email, admin.password);
    await account.submitLogin();
    await expect(page).toHaveURL(/\/admin$/);
    await expect(page.getByRole('heading', { name: 'Manage products' })).toBeVisible();
  });
  test('shows an API error for invalid credentials', async ({ page }) => {
    await page.route('**/api/login', route => ok(route, { success: false, message: 'Invalid credentials' }));
    const account = new AccountPage(page);
    await account.open();
    await account.fillLogin('player@example.test', 'wrong-password');
    await page.getByRole('button', { name: /sign in/i }).click();
    await expect(account.status).toContainText('Invalid credentials');
  });
  test('creates an account and confirms success', async ({ page }) => {
    await page.route('**/api/signup', route => ok(route, { success: true, message: 'Sign up successful' }, 201));
    const account = new AccountPage(page);
    await account.open('/signup');
    const player = AccountModel.player();
    await account.fillSignup(player.name, player.email, player.password);
    await page.getByRole('button', { name: /create account/i }).click();
    await expect(account.status).toContainText('Account created');
  });
  test('requires a valid email on signup', async ({ page }) => {
    await page.goto('/signup');
    await page.getByLabel('Player name').fill('Player One');
    await page.getByLabel('Email address').fill('not-an-email');
    await page.getByLabel('Password').fill('secure-password');
    await page.getByRole('button', { name: /create account/i }).click();
    await expect(page.getByLabel('Email address')).toHaveAttribute('type', 'email');
  });
  test('requests an OTP and carries the email into verification', async ({ page }) => {
    await page.route('**/api/send-otp', route => ok(route, { success: true, message: 'OTP sent' }));
    const account = new AccountPage(page);
    await page.goto('/forgot-password');
    await account.fillRecoveryEmail('player@example.test');
    await account.submitContinue();
    await expect(page).toHaveURL(/\/verify-otp\?email=/);
    await expect(page.locator('#email')).toHaveValue('player@example.test');
  });
  test('verifies OTP and carries the email into password reset', async ({ page }) => {
    await page.route('**/api/verify-otp', route => ok(route, { success: true, message: 'OTP verified' }));
    const account = new AccountPage(page);
    await page.goto('/verify-otp?email=player%40example.test');
    await account.fillOtp('123456');
    await account.submitContinue();
    await expect(page).toHaveURL(/\/reset-password\?email=/);
    await expect(page.getByLabel('Email address')).toHaveValue('player@example.test');
  });
  test('resets password after matching values are entered', async ({ page }) => {
    await page.route('**/api/reset-password', route => ok(route, { success: true, message: 'Password reset successfully' }));
    await page.goto('/reset-password?email=player%40example.test');
    await expect(page.getByLabel('Email address')).toHaveValue('player@example.test');
    await page.getByLabel('New password').fill('new-secure-password');
    await page.getByLabel('Confirm password').fill('new-secure-password');
    await page.getByRole('button', { name: 'Continue' }).click();
    await expect(page.getByRole('status')).toContainText('Password reset successfully');
  });
});
