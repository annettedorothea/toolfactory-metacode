#!/usr/bin/env node
import { readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const arg = process.argv[2];
if (!arg) {
    console.error('Usage: node scripts/bump-version.mjs <patch|minor|major|X.Y.Z>');
    process.exit(1);
}

const targets = [
    { file: 'package.json' },
    { file: 'language/package.json' },
    { file: 'examples/package.json' },
    {
        file: 'extension/package.json',
        pinDeps: ['@toolfactory.dev/metacode']
    },
    {
        file: 'examples/todo-api/app/package.json',
        pinDepsOnly: true,
        pinDeps: ['@toolfactory.dev/metacode']
    },
    {
        file: 'examples/todo-web/vue/package.json',
        pinDepsOnly: true,
        pinDeps: ['@toolfactory.dev/metacode']
    },
    {
        file: 'examples/todo-web/vanilla/package.json',
        pinDepsOnly: true,
        pinDeps: ['@toolfactory.dev/metacode']
    },
    {
        file: 'examples/orders-stream/package.json',
        pinDepsOnly: true,
        pinDeps: ['@toolfactory.dev/metacode']
    }
];

function parseVersion(v) {
    const m = /^(\d+)\.(\d+)\.(\d+)$/.exec(v);
    if (!m) {
        throw new Error(`Invalid version: ${v}`);
    }
    return { major: Number(m[1]), minor: Number(m[2]), patch: Number(m[3]) };
}

function formatVersion({ major, minor, patch }) {
    return `${major}.${minor}.${patch}`;
}

function nextVersion(current, bump) {
    if (/^\d+\.\d+\.\d+$/.test(bump)) {
        return bump;
    }
    const v = parseVersion(current);
    if (bump === 'patch') {
        v.patch += 1;
    } else if (bump === 'minor') {
        v.minor += 1;
        v.patch = 0;
    } else if (bump === 'major') {
        v.major += 1;
        v.minor = 0;
        v.patch = 0;
    } else {
        throw new Error(`Unknown bump: ${bump}`);
    }
    return formatVersion(v);
}

const rootPkg = JSON.parse(readFileSync(path.join(root, 'package.json'), 'utf8'));
const current = rootPkg.version;
const next = nextVersion(current, arg);

for (const target of targets) {
    const filePath = path.join(root, target.file);
    const pkg = JSON.parse(readFileSync(filePath, 'utf8'));
    if (!target.pinDepsOnly) {
        pkg.version = next;
    }
    for (const dep of target.pinDeps ?? []) {
        if (pkg.dependencies?.[dep] !== undefined) {
            pkg.dependencies[dep] = next;
        }
        if (pkg.devDependencies?.[dep] !== undefined) {
            pkg.devDependencies[dep] = next;
        }
    }
    writeFileSync(filePath, `${JSON.stringify(pkg, null, 4)}\n`);
    console.log(
        target.pinDepsOnly
            ? `${target.file}: pinned ${target.pinDeps.join(', ')} → ${next}`
            : `${target.file}: ${current} → ${next}`
    );
}

console.log(`Bumped to ${next}`);
