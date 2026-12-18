// @ts-check
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { defineConfig, devices } from '@playwright/test';

const root = path.dirname(fileURLToPath(import.meta.url));
const todoRoot = path.join(root, '../todo-api/app');
const vanillaRoot = path.join(root, '../todo-web/vanilla');
const apiPort = process.env.E2E_API_PORT || '3457';
const vanillaPort = process.env.E2E_VANILLA_PORT || '5275';
const apiUrl = `http://127.0.0.1:${apiPort}`;
const vanillaUrl = `http://127.0.0.1:${vanillaPort}`;

const apiServer = {
    command: 'node out/adapters/http/start.js',
    cwd: todoRoot,
    env: {
        ...process.env,
        TODO_DB: ':memory:',
        TODO_GATEWAY_PASSTHROUGH: '1',
        PORT: apiPort
    },
    url: `${apiUrl}/api`,
    reuseExistingServer: !process.env.CI,
    timeout: 120_000
};

const vanillaServer = {
    command: `npx vite --host 127.0.0.1 --port ${vanillaPort} --strictPort`,
    cwd: vanillaRoot,
    env: {
        ...process.env,
        TODO_API_URL: apiUrl
    },
    url: vanillaUrl,
    reuseExistingServer: !process.env.CI,
    timeout: 120_000
};

export default defineConfig({
    testDir: './e2e',
    fullyParallel: false,
    forbidOnly: !!process.env.CI,
    retries: process.env.CI ? 1 : 0,
    workers: 1,
    reporter: [['list'], ['html', { open: 'never' }]],
    use: {
        trace: 'on'
    },
    webServer: [apiServer, vanillaServer],
    projects: [
        {
            name: 'vanilla',
            use: { ...devices['Desktop Chrome'], baseURL: vanillaUrl }
        }
    ]
});
