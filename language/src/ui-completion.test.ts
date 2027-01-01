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
type TodoItem {
  id: String
  done: Boolean
}
command deleteTodo(todoId: String) {
  on success {
  }
}
query todoView(): {
  draft: String
  editingId: String
  visibleTodos: TodoItem[]
} {
  draft: String = "x"
  editingId: String = ""
  visibleTodos: TodoItem[] = compute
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
state {
}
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

    it('suggests imported queries in path positions', async () => {
        const root = await projectDir();
        await completion({
            text: `
import todos
state {
  todoView
}
if <|>
`,
            index: 0,
            parseOptions: { documentUri: URI.file(path.join(root, 'todo.ui')).toString() },
            disposeAfterCheck: true,
            assert: (list) => {
                assert.deepEqual(labels(list.items), ['todoView']);
            }
        });
    });

    it('suggests query fields after a view name', async () => {
        const root = await projectDir();
        await completion({
            text: `
import todos
state {
  todoView
}
if todoView.<|>
`,
            index: 0,
            parseOptions: { documentUri: URI.file(path.join(root, 'todo.ui')).toString() },
            disposeAfterCheck: true,
            assert: (list) => {
                assert.deepEqual(labels(list.items), ['draft', 'editingId', 'visibleTodos']);
            }
        });
    });

    it('suggests list item fields inside a list', async () => {
        const root = await projectDir();
        await completion({
            text: `
import todos
state {
  todoView
}
list todo from todoView.visibleTodos {
  if todo.<|>
}
`,
            index: 0,
            parseOptions: { documentUri: URI.file(path.join(root, 'todo.ui')).toString() },
            disposeAfterCheck: true,
            assert: (list) => {
                assert.deepEqual(labels(list.items), ['done', 'id']);
            }
        });
    });

    it('suggests array fields for a list source', async () => {
        const root = await projectDir();
        await completion({
            text: `
import todos
state {
  todoView
}
list todo from todoView.<|>
`,
            index: 0,
            parseOptions: { documentUri: URI.file(path.join(root, 'todo.ui')).toString() },
            disposeAfterCheck: true,
            assert: (list) => {
                assert.deepEqual(labels(list.items), ['visibleTodos']);
            }
        });
    });
});
