// @ts-check
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { defineConfig, devices } from '@playwright/test';

const root = path.dirname(fileURLToPath(import.meta.url));
const todoRoot = path.join(root, '../todo-api');
const vueRoot = path.join(root, '../todo-vue');
const vanillaRoot = path.join(root, '../todo-vanilla');
const apiPort = process.env.E2E_API_PORT || '3457';
const vuePort = process.env.E2E_VUE_PORT || '5174';
const vanillaPort = process.env.E2E_VANILLA_PORT || '5175';
const apiUrl = `http://127.0.0.1:${apiPort}`;
const vueUrl = `http://127.0.0.1:${vuePort}`;
const vanillaUrl = `http://127.0.0.1:${vanillaPort}`;

/** @type {'vue' | 'vanilla' | undefined} */
const only =
    process.env.E2E_PROJECT === 'vue' || process.env.E2E_PROJECT === 'vanilla'
        ? process.env.E2E_PROJECT
        : undefined;

const apiServer = {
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
};

const vueServer = {
    command: `npx vite --host 127.0.0.1 --port ${vuePort} --strictPort`,
    cwd: vueRoot,
    env: {
        ...process.env,
        TODO_API_URL: apiUrl
    },
    url: vueUrl,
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

const webServer = [apiServer];
if (!only || only === 'vue') {
    webServer.push(vueServer);
}
if (!only || only === 'vanilla') {
    webServer.push(vanillaServer);
}

const projects = [];
if (!only || only === 'vue') {
    projects.push({
        name: 'vue',
        use: { ...devices['Desktop Chrome'], baseURL: vueUrl }
    });
}
if (!only || only === 'vanilla') {
    projects.push({
        name: 'vanilla',
        use: { ...devices['Desktop Chrome'], baseURL: vanillaUrl }
    });
}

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
    webServer,
    projects
});
