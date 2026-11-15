#!/usr/bin/env node
/**
 * Launch sqlite3-admin on a custom PORT, bound to 127.0.0.1, without opening a browser.
 * Usage: PORT=3891 node scripts/run-sqlite3-admin.mjs <dbPath>
 */
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { spawn } from 'node:child_process';

const require = createRequire(import.meta.url);
const dbPath = path.resolve(process.argv[2] ?? '');
const port = Number(process.env.PORT || 0);

if (!dbPath || !fs.existsSync(dbPath)) {
    console.error(`[sqlite3-admin] missing database file: ${dbPath || '(none)'}`);
    process.exit(1);
}
if (!Number.isFinite(port) || port <= 0) {
    console.error('[sqlite3-admin] set PORT to a positive integer');
    process.exit(1);
}

const pkgDir = path.dirname(require.resolve('sqlite3-admin/package.json'));
const source = fs.readFileSync(path.join(pkgDir, 'index.js'), 'utf8');

const listenNeedle = 'app.listen(PORT, () => {';
if (!source.includes('const PORT = 1234;')) {
    console.error(
        '[sqlite3-admin] unexpected package: PORT declaration changed — update run-sqlite3-admin.mjs'
    );
    process.exit(1);
}
if (!source.includes(listenNeedle)) {
    console.error(
        '[sqlite3-admin] unexpected package: listen() shape changed — update run-sqlite3-admin.mjs'
    );
    process.exit(1);
}

const patched = source
    .replace('const PORT = 1234;', `const PORT = ${port};`)
    .replace(listenNeedle, "app.listen(PORT, '127.0.0.1', () => {")
    .replace(/openBrowser\(`http:\/\/localhost:\$\{PORT\}`\);/, '/* no auto-open */');

if (!patched.includes(`const PORT = ${port};`)) {
    console.error('[sqlite3-admin] PORT patch failed');
    process.exit(1);
}
if (!patched.includes("app.listen(PORT, '127.0.0.1', () => {")) {
    console.error('[sqlite3-admin] listen-host patch failed');
    process.exit(1);
}

const entry = path.join(pkgDir, `_admin_${port}.cjs`);
fs.writeFileSync(entry, patched);

const child = spawn(process.execPath, [entry, dbPath], {
    cwd: pkgDir,
    stdio: 'inherit',
    env: process.env
});

child.on('exit', (code, signal) => {
    if (signal) {
        process.kill(process.pid, signal);
        return;
    }
    process.exit(code ?? 0);
});
