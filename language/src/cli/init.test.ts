import assert from 'node:assert/strict';
import { mkdtemp, readFile, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { describe, it } from 'node:test';
import { initProject, slugName } from './init.js';

describe('metacode init', () => {
    it('slugifies project names', () => {
        assert.equal(slugName('Zeit Erfassung'), 'zeit-erfassung');
    });

    it('writes the health skeleton', async () => {
        const dir = await mkdtemp(path.join(tmpdir(), 'metacode-init-'));
        const target = path.join(dir, 'zeit');
        await initProject({ name: 'Zeit Erfassung', dir: target });
        const pkg = JSON.parse(await readFile(path.join(target, 'package.json'), 'utf8')) as {
            name: string;
        };
        assert.equal(pkg.name, 'zeit-erfassung');
        const api = await readFile(path.join(target, 'api', 'health.mcode'), 'utf8');
        assert.match(api, /query getHealth/);
        const ui = await readFile(path.join(target, 'ui', 'health.ui'), 'utf8');
        assert.match(ui, /healthView/);
        const apiMcode = await readFile(path.join(target, 'api', 'health.mcode'), 'utf8');
        assert.match(apiMcode, /timestamp: DateTime/);
        const spec = await readFile(
            path.join(target, 'mcp', 'specs', 'public', '01-get-health.md'),
            'utf8'
        );
        assert.match(spec, /getHealth/);
        const readme = await readFile(path.join(target, 'README.md'), 'utf8');
        assert.match(readme, /Zeit Erfassung/);
    });

    it('refuses a non-empty target', async () => {
        const dir = await mkdtemp(path.join(tmpdir(), 'metacode-init-'));
        await writeFile(path.join(dir, 'keep.txt'), 'x');
        await assert.rejects(() => initProject({ name: 'Nope', dir }), /not empty/);
    });
});
