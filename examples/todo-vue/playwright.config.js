// @ts-check
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { defineConfig, devices } from '@playwright/test';

const root = path.dirname(fileURLToPath(import.meta.url));
const todoRoot = path.join(root, '../todo-api');
const apiPort = process.env.E2E_API_PORT || '3457';
const uiPort = process.env.E2E_UI_PORT || '5174';
const apiUrl = `http://127.0.0.1:${apiPort}`;
const uiUrl = `http://127.0.0.1:${uiPort}`;

export default defineConfig({
    testDir: './e2e',
    fullyParallel: false,
    forbidOnly: !!process.env.CI,
    retries: process.env.CI ? 1 : 0,
    workers: 1,
    reporter: [['list'], ['html', { open: 'never' }]],
    use: {
        baseURL: process.env.TODO_BASE_URL || uiUrl,
        trace: 'on'
    },
    webServer: [
        {
            command: 'node out/adapters/http/start.js',
            cwd: todoRoot,
            env: {
                ...process.env,
                TODO_DB: ':memory:',
                TODO_GATEWAY_PASSTHROUGH: '1',
                PORT: apiPort
            },
            url: `${apiUrl}/api/todos/all?categoryId=defaultCategory`,
            reuseExistingServer: !process.env.CI,
            timeout: 120_000
        },
        {
            command: `npx vite --host 127.0.0.1 --port ${uiPort} --strictPort`,
            cwd: root,
            env: {
                ...process.env,
                TODO_API_URL: apiUrl
            },
            url: uiUrl,
            reuseExistingServer: !process.env.CI,
            timeout: 120_000
        }
    ],
    projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'] } }]
});
