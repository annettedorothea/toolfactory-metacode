import assert from 'node:assert/strict';
import { mkdtemp, writeFile } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { describe, it } from 'node:test';
import { URI } from 'langium';
import { NodeFileSystem } from 'langium/node';
import { expectCompletion } from 'langium/test';
import { createMetacodeServices } from './metacode-module.js';

const TODOS_MCODE = `module todos
version v1
command deleteTodo(todoId: String) {
  on success {
  }
}
query todoView(): { draft: String } {
  draft: String = "x"
}
`;

const COMMONS_MCODE = `module commons
version v1
command changeFilter(filter: String) {
  on success {
  }
}
`;

const services = createMetacodeServices(NodeFileSystem).MetacodeUi;
const completion = expectCompletion(services);

async function projectDir(): Promise<string> {
    const root = await mkdtemp(path.join(os.tmpdir(), 'metacode-ui-complete-'));
    await writeFile(path.join(root, 'todos.mcode'), TODOS_MCODE);
    await writeFile(path.join(root, 'commons.mcode'), COMMONS_MCODE);
    return root;
}

function labels(items: { label: string }[]): string[] {
    return items.map((item) => item.label).sort((a, b) => a.localeCompare(b));
}

describe('ui completion', () => {
    it('suggests imported commands after ->', async () => {
        const root = await projectDir();
        await completion({
            text: `
import todos
button clear {
  on click -> <|>
}
`,
            index: 0,
            parseOptions: { documentUri: URI.file(path.join(root, 'todo.ui')).toString() },
            disposeAfterCheck: true,
            assert: (list) => {
                assert.deepEqual(labels(list.items), ['todos.deleteTodo']);
            }
        });
    });

    it('suggests sibling modules on import', async () => {
        const root = await projectDir();
        await completion({
            text: `import <|>
`,
            index: 0,
            parseOptions: { documentUri: URI.file(path.join(root, 'todo.ui')).toString() },
            disposeAfterCheck: true,
            assert: (list) => {
                assert.deepEqual(labels(list.items), ['commons', 'todos']);
            }
        });
    });
});
