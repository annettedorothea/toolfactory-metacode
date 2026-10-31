import assert from 'node:assert/strict';
import { mkdtemp, writeFile, mkdir } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { describe, it } from 'node:test';
import { listSiblingMcodeFiles } from './generate-on-validate.js';

describe('listSiblingMcodeFiles', () => {
    it('lists only .mcode files in the project root, not nested ones', async () => {
        const root = await mkdtemp(path.join(os.tmpdir(), 'metacode-mcode-'));
        await writeFile(path.join(root, 'todo.mcode'), 'module todo\nversion v1\n');
        await writeFile(path.join(root, 'todoClient.mcode'), 'module todoClient\nversion v1\n');
        await writeFile(path.join(root, 'readme.md'), '# no');
        const nested = path.join(root, 'nested');
        await mkdir(nested);
        await writeFile(path.join(nested, 'other.mcode'), 'module other\nversion v1\n');

        const files = await listSiblingMcodeFiles(root);
        assert.deepEqual(
            files.map((f) => path.basename(f)),
            ['todo.mcode', 'todoClient.mcode']
        );
    });
});
