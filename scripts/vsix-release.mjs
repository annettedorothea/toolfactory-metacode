#!/usr/bin/env node
import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const version = JSON.parse(readFileSync(path.join(root, 'package.json'), 'utf8')).version;
const vsixName = `metacode-extension-${version}.vsix`;
const vsixPath = path.join(root, 'extension', vsixName);
const tag = `v${version}`;

if (!existsSync(vsixPath)) {
    console.error(`Missing ${vsixPath}. Run npm run package first.`);
    process.exit(1);
}

const result = spawnSync(
    'gh',
    ['release', 'create', tag, vsixPath, '--title', tag, '--generate-notes'],
    { cwd: root, stdio: 'inherit' }
);
process.exit(result.status ?? 1);
