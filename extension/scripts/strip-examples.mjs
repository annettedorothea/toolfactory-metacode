import { rm, readdir, stat } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'examples');
const dropNames = new Set([
    'node_modules',
    'out',
    'dist',
    'playwright-report',
    'test-results',
    '.DS_Store'
]);

async function walk(dir) {
    let entries;
    try {
        entries = await readdir(dir, { withFileTypes: true });
    } catch {
        return;
    }
    for (const entry of entries) {
        const full = path.join(dir, entry.name);
        if (entry.isDirectory()) {
            if (dropNames.has(entry.name)) {
                await rm(full, { recursive: true, force: true });
                continue;
            }
            await walk(full);
            continue;
        }
        if (
            entry.name === 'metacode.config.json' ||
            entry.name.endsWith('.tsbuildinfo') ||
            entry.name.endsWith('.sqlite') ||
            entry.name.endsWith('.sqlite-journal') ||
            entry.name.endsWith('.pem')
        ) {
            await rm(full, { force: true });
        }
    }
}

const info = await stat(root).catch(() => undefined);
if (info?.isDirectory()) {
    await walk(root);
}
