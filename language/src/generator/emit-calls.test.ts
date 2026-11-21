import assert from 'node:assert/strict';
import { mkdtemp, readFile, writeFile } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { describe, it } from 'node:test';
import { loadMetacodePaths } from '../cli/load.js';
import { generateProject } from './generate.js';

describe('emit call', () => {
    it('awaits call via modules api inside try before return', async () => {
        const projectRoot = await mkdtemp(path.join(os.tmpdir(), 'metacode-calls-'));
        await writeFile(
            path.join(projectRoot, 'package.json'),
            JSON.stringify({ name: 'calls-fixture', version: '0.0.1' })
        );
        const mcodePath = path.join(projectRoot, 'demo.mcode');
        await writeFile(
            mcodePath,
            `module demo
version v1
command followUp(categoryId: String) {
  on success {
  }
}
command start(categoryId: String): { categoryId: String } {
  on success {
    call [followUp]
  }
}
`
        );
        const loaded = await loadMetacodePaths([projectRoot]);
        assert.equal(loaded.modules.length, 1);
        await generateProject({ projectRoot, modules: loaded.modules });
        const start = await readFile(
            path.join(projectRoot, 'src/generated/demo/commands/start.ts'),
            'utf8'
        );
        const callIdx = start.indexOf(
            'await deps.modules.demo.followUp({ categoryId: bag.categoryId! }, { timestamp: bag.timestamp, credential: bag.credential });'
        );
        const catchIdx = start.indexOf('} catch (error) {');
        const returnIdx = start.indexOf('return { categoryId: bag.categoryId! };');
        assert.ok(callIdx >= 0);
        assert.ok(catchIdx > callIdx);
        assert.ok(returnIdx > catchIdx);
        assert.match(
            start,
            /return deps\.transaction\.run\('demo\.start', \(\) => runStart\(bag, deps\)\);/
        );
        assert.match(start, /transaction: Transaction/);
        assert.match(start, /modules: DemoModules/);
        assert.doesNotMatch(start, /import \{ followUp \}/);
        assert.match(start, /spawn: Spawn/);
    });

    it('omits empty follow-up if when outcome has neither call nor spawn', async () => {
        const projectRoot = await mkdtemp(path.join(os.tmpdir(), 'metacode-nofollow-'));
        await writeFile(
            path.join(projectRoot, 'package.json'),
            JSON.stringify({ name: 'nofollow-fixture', version: '0.0.1' })
        );
        const mcodePath = path.join(projectRoot, 'demo.mcode');
        await writeFile(
            mcodePath,
            `module demo
version v1
command start {
  on success {
  }
}
`
        );
        const loaded = await loadMetacodePaths([projectRoot]);
        assert.equal(loaded.modules.length, 1);
        await generateProject({ projectRoot, modules: loaded.modules });
        const start = await readFile(
            path.join(projectRoot, 'src/generated/demo/commands/start.ts'),
            'utf8'
        );
        const tryBody = start.slice(start.indexOf('try {'), start.indexOf('} catch (error)'));
        assert.equal(tryBody.includes("if (outcome === 'success')"), false);
    });

    it('emits spawn via modules api without await inside try', async () => {
        const projectRoot = await mkdtemp(path.join(os.tmpdir(), 'metacode-spawn-'));
        await writeFile(
            path.join(projectRoot, 'package.json'),
            JSON.stringify({ name: 'spawn-fixture', version: '0.0.1' })
        );
        const mcodePath = path.join(projectRoot, 'demo.mcode');
        await writeFile(
            mcodePath,
            `module demo
version v1
command notify(description: String) {
  on success {
  }
}
command start(description: String) {
  on success {
    spawn [notify]
  }
}
`
        );
        const loaded = await loadMetacodePaths([projectRoot]);
        assert.equal(loaded.modules.length, 1);
        await generateProject({ projectRoot, modules: loaded.modules });
        const start = await readFile(
            path.join(projectRoot, 'src/generated/demo/commands/start.ts'),
            'utf8'
        );
        const spawnIdx = start.indexOf(
            'deps.spawn(() => deps.modules.demo.notify({ description: bag.description! }, { timestamp: bag.timestamp, credential: bag.credential }));'
        );
        const catchIdx = start.indexOf('} catch (error) {');
        assert.ok(spawnIdx >= 0);
        assert.ok(catchIdx > spawnIdx);
        assert.doesNotMatch(start, /import \{ notify \}/);
    });

    it('guards the error journal write in queries so it cannot mask the error', async () => {
        const projectRoot = await mkdtemp(path.join(os.tmpdir(), 'metacode-query-catch-'));
        await writeFile(
            path.join(projectRoot, 'package.json'),
            JSON.stringify({ name: 'query-catch-fixture', version: '0.0.1' })
        );
        await writeFile(
            path.join(projectRoot, 'demo.mcode'),
            `module demo
version v1
query names(): { names: String[] } {
  names: String[] = compute
}
`
        );
        const loaded = await loadMetacodePaths([projectRoot]);
        await generateProject({ projectRoot, modules: loaded.modules });
        const query = await readFile(
            path.join(projectRoot, 'src/generated/demo/queries/names.ts'),
            'utf8'
        );
        assert.match(
            query,
            /\} catch \(error\) \{\n {8}try \{\n {12}await journal\('failed', \{ error \}\);\n {8}\} catch \{\n {8}\}\n {8}throw error;/
        );
    });
});
