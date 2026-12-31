import { expect, test } from '@playwright/test';
import { apiAsAdmin, login, unique } from './support';

test('the administrator creates a client', async ({ page, request }) => {
  const name = unique('Cliente');
  await login(page);
  await page.goto('/#/company/clients');

  await page.getByRole('button', { name: 'Novo' }).click();
  await page.getByRole('dialog').locator('#name').fill(name);
  await page.getByRole('dialog').getByRole('button', { name: 'Guardar' }).click();

  await expect(page.getByText('Cliente adicionado com sucesso.')).toBeVisible();
  const api = await apiAsAdmin(request);
  const clients = await api.get('/clients?pageNo=0&pageSize=1000&sortBy=name&sortDirection=ASC');
  expect(clients.objectList.map((client: any) => client.name)).toContain(name);
});

test('editing a vehicle saves the road tax date', async ({ page, request }) => {
  const api = await apiAsAdmin(request);
  const vehicle = await api.post('/vehicles', { registration: unique('E2E'), roadTaxDate: '2027-03-01' });
  await login(page);
  await page.goto(`/#/inventory/vehicles/edit-vehicle/${vehicle.vehicleId}`);

  const roadTax = page.locator('#roadTaxDate');
  await expect(roadTax).toHaveValue('01/03/2027');
  await roadTax.click();
  await roadTax.press('Control+a');
  await roadTax.pressSequentially('15/04/2028');
  await roadTax.press('Tab');
  await page.getByRole('button', { name: 'Guardar' }).click();

  await expect(page.getByText('Viatura atualizada com sucesso.')).toBeVisible();
  expect((await api.get(`/vehicles/${vehicle.vehicleId}`)).roadTaxDate).toBe('2028-04-15');
});
