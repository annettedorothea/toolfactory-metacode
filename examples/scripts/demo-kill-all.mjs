#!/usr/bin/env node
import { spawnSync } from 'node:child_process';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

const logTag = 'demo:kill-all';

function portFromEnv(name, fallback) {
    const raw = process.env[name]?.trim();
    const port = Number.parseInt(raw || String(fallback), 10);
    return Number.isFinite(port) && port > 0 ? port : fallback;
}

export function demoPorts() {
    return [portFromEnv('PORT', 3000), portFromEnv('UI_PORT', 5173)];
}

function listenerPids(port) {
    const raw = spawnSync('lsof', ['-nP', `-iTCP:${port}`, '-sTCP:LISTEN', '-t'], {
        encoding: 'utf8'
    });
    if (raw.status !== 0) {
        return [];
    }
    return raw.stdout
        .trim()
        .split(/\n/)
        .filter(Boolean)
        .map((line) => Number(line))
        .filter((pid) => Number.isInteger(pid) && pid > 0);
}

function signalListeners(port, signal, logTagName) {
    for (const pid of listenerPids(port)) {
        try {
            process.kill(pid, signal);
            console.log(`[${logTagName}] sent ${signal} to pid ${pid} on port ${port}`);
        } catch {
            /* already gone */
        }
    }
}

export function killDemoPorts(logTagName = logTag) {
    console.log(`[${logTagName}] stopping listeners on demo ports…`);
    for (const port of demoPorts()) {
        signalListeners(port, 'SIGTERM', logTagName);
    }
    const deadline = Date.now() + 2000;
    while (Date.now() < deadline && demoPorts().some((port) => listenerPids(port).length > 0)) {
        spawnSync('sleep', ['0.1']);
    }
    for (const port of demoPorts()) {
        signalListeners(port, 'SIGKILL', logTagName);
    }
    console.log(`[${logTagName}] done.`);
}

if (process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href) {
    killDemoPorts();
}
