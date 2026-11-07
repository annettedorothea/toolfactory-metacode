import { spawn } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { killDemoPorts } from './demo-kill-all.mjs';

const root = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const apiPort = process.env.PORT || '3000';
const uiPort = process.env.UI_PORT || '5173';
const logTag = 'start';

console.log(`[${logTag}] stopping previous demo processes…`);
killDemoPorts(logTag);

function run(cwd, command, args, env = {}) {
    const child = spawn(command, args, {
        cwd,
        env: { ...process.env, ...env },
        stdio: 'inherit',
        shell: process.platform === 'win32'
    });
    child.on('exit', (code, signal) => {
        if (signal) {
            process.kill(process.pid, signal);
        } else if (code && code !== 0) {
            process.exit(code);
        }
    });
    return child;
}

const api = run(path.join(root, 'todo-api'), 'npm', ['run', 'start:memory'], {
    PORT: apiPort
});
const ui = run(
    path.join(root, 'todo-vue'),
    'npm',
    ['run', 'dev', '--', '--host', '127.0.0.1', '--port', uiPort],
    {
        TODO_API_URL: `http://127.0.0.1:${apiPort}`
    }
);

function shutdown() {
    api.kill('SIGTERM');
    ui.kill('SIGTERM');
}

process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);
