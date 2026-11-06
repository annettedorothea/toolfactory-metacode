import assert from 'node:assert/strict';
import { mkdtemp, readFile, writeFile } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { describe, it } from 'node:test';
import { loadMetacodePaths } from '../cli/load.js';
import { generateProject } from './generate.js';

describe('emit calls', () => {
    it('awaits calls after commit and before return', async () => {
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
    calls (followUp)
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
        const commitIdx = start.indexOf('await deps.transaction.commit();');
        const callIdx = start.indexOf('await followUp(bag.categoryId!, deps);');
        const returnIdx = start.indexOf('return { categoryId: bag.categoryId! };');
        assert.ok(commitIdx >= 0);
        assert.ok(callIdx > commitIdx);
        assert.ok(returnIdx > callIdx);
        assert.match(start, /import \{ followUp \} from '\.\/followUp\.js';/);
    });
});
