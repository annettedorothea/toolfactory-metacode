import { spawn } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const todoRoot = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const children = [];
let shuttingDown = false;

function run(command, args) {
    const child = spawn(command, args, {
        cwd: todoRoot,
        stdio: 'inherit',
        env: process.env
    });
    children.push(child);
    child.on('exit', (code, signal) => {
        if (shuttingDown || signal) return;
        shutdown(code ?? 0);
    });
}

function shutdown(code = 0) {
    if (shuttingDown) return;
    shuttingDown = true;
    for (const child of children) {
        if (!child.killed) child.kill('SIGTERM');
    }
    process.exit(code);
}

process.on('SIGINT', () => shutdown(0));
process.on('SIGTERM', () => shutdown(0));

run('tsc', ['-b', 'tsconfig.src.json', '--watch', '--preserveWatchOutput']);
run(process.execPath, ['--watch', 'out/adapters/http/start.js']);
