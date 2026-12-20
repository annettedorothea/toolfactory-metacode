import assert from 'node:assert/strict';
import { mkdtemp, writeFile } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { describe, it } from 'node:test';
import { URI } from 'langium';
import { NodeFileSystem } from 'langium/node';
import { expectCompletion } from 'langium/test';
import { fileURLToPath } from 'node:url';
import { createMetacodeServices } from './metacode-module.js';

const TODO_MCODE = `module todo
version v1
type Todo {
  id: String
}
lookups {
  hasTodo(todoId: String): Boolean
}
effects {
  addTodo(id: String): Todo
}
command createTodo(description: String) {
  on success {
  }
}
query getAllTodos(): { todoList: String[] } {
  todoList: String[] = compute
}
`;

const LOGGING_MCODE = `module logging
version v1
effects {
  appendLog(description: String)
}
command log(description: String) {
  on success {
    appendLog
  }
}
`;

const services = createMetacodeServices(NodeFileSystem).MetacodeApi;
const completion = expectCompletion(services);

async function projectDir(): Promise<string> {
    const root = await mkdtemp(path.join(os.tmpdir(), 'metacode-api-complete-'));
    await writeFile(path.join(root, 'todo.mcode'), TODO_MCODE);
    await writeFile(path.join(root, 'logging.mcode'), LOGGING_MCODE);
    return root;
}

function labels(items: { label: string }[]): string[] {
    return items.map((item) => item.label).sort((a, b) => a.localeCompare(b));
}

describe('api completion', () => {
    it('suggests imported commands and queries on maps', async () => {
        const root = await projectDir();
        await completion({
            text: `
import todo
GET "/todos/all" {
  maps <|>
}
`,
            index: 0,
            parseOptions: { documentUri: URI.file(path.join(root, 'todo.api')).toString() },
            disposeAfterCheck: true,
            assert: (list) => {
                assert.deepEqual(labels(list.items), ['todo.createTodo', 'todo.getAllTodos']);
            }
        });
    });

    it('suggests operation names after a module prefix', async () => {
        const root = await projectDir();
        await completion({
            text: `
import todo
GET "/todos/all" {
  maps todo.<|>
}
`,
            index: 0,
            parseOptions: { documentUri: URI.file(path.join(root, 'todo.api')).toString() },
            disposeAfterCheck: true,
            assert: (list) => {
                assert.deepEqual(labels(list.items), ['createTodo', 'getAllTodos']);
            }
        });
    });

    it('filters maps suggestions by the typed prefix', async () => {
        const root = await projectDir();
        await completion({
            text: `
import todo
GET "/todos/all" {
  maps todo.get<|>
}
`,
            index: 0,
            parseOptions: { documentUri: URI.file(path.join(root, 'todo.api')).toString() },
            disposeAfterCheck: true,
            assert: (list) => {
                assert.deepEqual(labels(list.items), ['getAllTodos']);
            }
        });
    });

    it('does not suggest operations from modules that are not imported', async () => {
        const root = await projectDir();
        await completion({
            text: `
import todo
GET "/todos/all" {
  maps <|>
}
`,
            index: 0,
            parseOptions: { documentUri: URI.file(path.join(root, 'todo.api')).toString() },
            disposeAfterCheck: true,
            assert: (list) => {
                assert.equal(
                    list.items.some((item) => item.label.includes('log')),
                    false
                );
                assert.equal(
                    list.items.some(
                        (item) => item.label.includes('hasTodo') || item.label.includes('addTodo')
                    ),
                    false
                );
            }
        });
    });

    it('suggests sibling modules on import', async () => {
        const root = await projectDir();
        await completion({
            text: `import <|>
`,
            index: 0,
            parseOptions: { documentUri: URI.file(path.join(root, 'todo.api')).toString() },
            disposeAfterCheck: true,
            assert: (list) => {
                assert.deepEqual(labels(list.items), ['logging', 'todo']);
            }
        });
    });

    it('suggests every project module even when a name is already typed', async () => {
        const root = await projectDir();
        await completion({
            text: `import todo<|>
`,
            index: 0,
            parseOptions: { documentUri: URI.file(path.join(root, 'todo.api')).toString() },
            disposeAfterCheck: true,
            assert: (list) => {
                assert.deepEqual(labels(list.items), ['logging', 'todo']);
            }
        });
    });

    it('suggests the todo-api project modules for examples/todo-api/app/todo.api', async () => {
        const apiPath = fileURLToPath(
            new URL('../../examples/todo-api/app/todo.api', import.meta.url)
        );
        await completion({
            text: `import <|>
`,
            index: 0,
            parseOptions: { documentUri: URI.file(apiPath).toString() },
            disposeAfterCheck: true,
            assert: (list) => {
                assert.deepEqual(labels(list.items), ['logging', 'todo']);
            }
        });
    });
});
