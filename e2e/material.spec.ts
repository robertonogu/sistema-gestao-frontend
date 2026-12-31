import { expect, test } from '@playwright/test';
import { apiAsAdmin, login, unique } from './support';

test('a material request goes from the employee to the office', async ({ browser, request }) => {
  const api = await apiAsAdmin(request);
  const employeeName = unique('Funcionario');
  const constructionName = unique('Obra');
  const material = unique('Cimento');
  const username = `e2e${Date.now()}`;
  const password = 'e2e-employee-password';

  const client = await api.post('/clients', { name: unique('Cliente') });
  const employee = await api.post('/employees', { name: employeeName, nif: Math.floor(100000000 + Math.random() * 899999999), internal: true,
    baseSalary: 900, allowance: 0, foodAllowance: 0, healthInsurance: 0 });
  const construction = await api.postPart('/constructions', 'construction',
    { name: constructionName, address: 'Rua de Teste', clientId: client.originId, initialDate: '2026-01-05', budgetItems: [] });
  await api.post('/costEmployeeHours', { employeeId: employee.originId, constructionId: construction.constructionId, hourCost: 10 });
  await api.post('/users', { username, password, role: 'EMPLOYEE', employeeId: employee.originId });

  const employeePage = await (await browser.newContext()).newPage();
  await login(employeePage, username, password);
  await employeePage.goto('/#/app/material');
  await employeePage.getByRole('button', { name: 'Novo pedido de material' }).click();
  await employeePage.getByRole('button', { name: 'Material', exact: true }).click();
  await employeePage.locator('input[maxlength="120"]').fill(material);
  await employeePage.getByRole('button', { name: 'Adicionar' }).click();
  await employeePage.getByRole('button', { name: 'Enviar pedido' }).click();
  await expect(employeePage.getByText('Pedido enviado')).toBeVisible();

  const officePage = await (await browser.newContext()).newPage();
  await login(officePage);
  await officePage.goto('/#/people/requests');
  await officePage.getByRole('button', { name: /Material/ }).click();
  const card = officePage.locator('.surface-card', { hasText: material }).last();
  await card.getByRole('button', { name: 'Encomendar' }).click();

  await expect(card.getByText('Encomendado').first()).toBeVisible();

  await employeePage.reload();
  await expect(employeePage.getByText('1 encomendado')).toBeVisible();
});
