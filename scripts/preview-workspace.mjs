import { spawn } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const workspace =
    process.argv[2] ?? process.env.METACODE_PREVIEW_WORKSPACE ?? path.join(root, 'examples');
const cursorBin =
    process.env.CURSOR_BIN ??
    '/Applications/Cursor.app/Contents/Resources/app/bin/cursor';

const child = spawn(
    cursorBin,
    [
        '--extensionDevelopmentPath',
        path.join(root, 'extension'),
        '--disable-extension=toolfactory.metacode-extension',
        workspace
    ],
    { cwd: root, stdio: 'inherit', env: process.env }
);

child.on('exit', (code, signal) => {
    if (signal) {
        process.exit(1);
    }
    process.exit(code ?? 0);
});
