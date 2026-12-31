import { APIRequestContext, expect, Page } from '@playwright/test';
import { admin, apiUrl } from '../playwright.config';

export function unique(prefix: string): string {
  return `${prefix} ${Date.now().toString(36)}`;
}

export async function login(page: Page, username = admin.username, password = admin.password): Promise<void> {
  await page.goto('/#/auth/login');
  await page.locator('#username').fill(username);
  await page.locator('#password').fill(password);
  await page.getByRole('button', { name: 'Entrar' }).click();
  await expect(page).not.toHaveURL(/auth\/login/);
}

export async function apiAsAdmin(request: APIRequestContext) {
  const session = await (await request.post(`${apiUrl}/auth/login`, { data: admin })).json();
  const headers = { Authorization: `Bearer ${session.token}` };

  async function read(response: any) {
    expect(response.ok(), `${response.url()} ${await response.text()}`).toBeTruthy();
    return response.json();
  }

  return {
    get: async (url: string) => read(await request.get(apiUrl + url, { headers })),
    post: async (url: string, data: object) => read(await request.post(apiUrl + url, { headers, data })),
    postPart: async (url: string, name: string, data: object) => read(await request.post(apiUrl + url, {
      headers,
      multipart: { [name]: { name: `${name}.json`, mimeType: 'application/json', buffer: Buffer.from(JSON.stringify(data)) } }
    }))
  };
}
