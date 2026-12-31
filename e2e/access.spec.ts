import { expect, test } from '@playwright/test';
import { apiUrl } from '../playwright.config';
import { login } from './support';

test('visitors are sent to the login page', async ({ page }) => {
  await page.goto('/#/inventory/vehicles');

  await expect(page).toHaveURL(/auth\/login/);
});

test('a wrong password is explained and keeps the visitor out', async ({ page }) => {
  await page.goto('/#/auth/login');
  await page.locator('#username').fill('nobody');
  await page.locator('#password').fill('wrong-password');
  await page.getByRole('button', { name: 'Entrar' }).click();

  await expect(page.locator('.lg-alert-error')).toBeVisible();
  await expect(page).toHaveURL(/auth\/login/);
});

test('the screen says when the server cannot be reached', async ({ page }) => {
  await login(page);
  await page.route(`${apiUrl}/clients**`, route => route.abort());

  await page.goto('/#/company/clients');

  await expect(page.getByText('Sem ligação ao servidor.').first()).toBeVisible();
  await expect(page.locator('.p-datatable-loading-overlay')).toHaveCount(0);
});
