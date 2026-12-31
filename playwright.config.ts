import { defineConfig } from '@playwright/test';
import * as path from 'path';

export const apiUrl = 'http://localhost:8090';
export const admin = { username: 'admin', password: 'e2e-admin-password' };

const apiFolder = path.resolve(__dirname, '../sistema-gestao-api-master');

export default defineConfig({
  testDir: './e2e',
  workers: 1,
  timeout: 60_000,
  expect: { timeout: 15_000 },
  use: {
    baseURL: 'http://localhost:4300',
    channel: 'chrome',
    locale: 'pt-PT',
    trace: 'retain-on-failure'
  },
  webServer: [
    {
      command: process.platform === 'win32' ? '.\\mvnw.cmd spring-boot:run' : './mvnw spring-boot:run',
      cwd: apiFolder,
      url: `${apiUrl}/actuator/health`,
      timeout: 240_000,
      reuseExistingServer: false,
      env: {
        SPRING_PROFILES_ACTIVE: 'dev',
        SPRING_DATASOURCE_URL: 'jdbc:mysql://localhost:3306/alveda_gold_e2e?createDatabaseIfNotExist=true',
        SERVER_PORT: '8090',
        ADMIN_USERNAME: admin.username,
        ADMIN_PASSWORD: admin.password
      }
    },
    {
      command: 'npx ng serve --configuration e2e --port 4300',
      url: 'http://localhost:4300',
      timeout: 240_000,
      reuseExistingServer: false
    }
  ]
});
