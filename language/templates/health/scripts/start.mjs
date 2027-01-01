import { spawn } from 'node:child_process';

const children = [];
let shuttingDown = false;

function run(command, args, extraEnv = {}) {
    const child = spawn(command, args, {
        stdio: 'inherit',
        env: { ...process.env, ...extraEnv }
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

run('npm', ['run', 'api']);
run('npm', ['run', 'ui']);
