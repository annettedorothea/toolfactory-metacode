import { execFileSync } from 'node:child_process';

const ports = [
    3000,
    3001,
    3002,
    5173,
    5174,
    5175,
    5183,
    5184,
    5185,
    3891,
    3892,
    3893
];

function pidsOnPort(port) {
    try {
        const out = execFileSync('lsof', ['-nP', `-iTCP:${port}`, '-sTCP:LISTEN', '-t'], {
            encoding: 'utf8'
        });
        return out
            .split(/\s+/)
            .map((s) => s.trim())
            .filter(Boolean);
    } catch {
        return [];
    }
}

function killPid(pid, signal) {
    try {
        process.kill(Number(pid), signal);
        return signal;
    } catch (err) {
        if (err && typeof err === 'object' && 'code' in err && err.code === 'ESRCH') {
            return 'gone';
        }
        const code = err && typeof err === 'object' && 'code' in err ? err.code : err;
        return `fail:${code}`;
    }
}

const seen = new Set();
let killed = 0;

for (const port of ports) {
    const pids = pidsOnPort(port);
    if (pids.length === 0) {
        console.log(`:${port}  idle`);
        continue;
    }
    for (const pid of pids) {
        if (seen.has(pid)) {
            console.log(`:${port}  pid ${pid} (already signaled)`);
            continue;
        }
        seen.add(pid);
        const result = killPid(pid, 'SIGTERM');
        console.log(`:${port}  pid ${pid} → ${result}`);
        if (result === 'SIGTERM') killed += 1;
    }
}

if (killed > 0) {
    const until = Date.now() + 500;
    while (Date.now() < until) {
        /* brief wait for SIGTERM */
    }
    for (const pid of seen) {
        try {
            process.kill(Number(pid), 0);
        } catch {
            continue;
        }
        const result = killPid(pid, 'SIGKILL');
        console.log(`pid ${pid} → ${result}`);
    }
}

console.log(killed === 0 ? 'No live listeners signaled.' : `Signaled ${killed} process(es).`);
