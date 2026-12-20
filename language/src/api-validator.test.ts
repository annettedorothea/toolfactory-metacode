import assert from 'node:assert/strict';
import { mkdtemp, writeFile } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { describe, it } from 'node:test';
import { loadMetacodePaths, hasErrors } from './cli/load.js';

const MCODE = `module todo
version v1
command createTodo(description: String, categoryId: String, dueDate: DateTime?) {
  on success {
  }
}
query getAllTodos(categoryId: String): { todoList: String[] } {
  todoList: String[] = compute
}
`;

async function loadApi(api: string) {
    const root = await mkdtemp(path.join(os.tmpdir(), 'metacode-api-'));
    await writeFile(path.join(root, 'todo.mcode'), MCODE);
    await writeFile(path.join(root, 'todo.api'), api);
    return loadMetacodePaths([root]);
}

describe('api validator', () => {
    it('accepts a thin HTTP mapping onto commands and queries', async () => {
        const loaded = await loadApi(`
import todo
base "/api"
GET "/todos/all" {
  params {
    query categoryId
    query uuid?
  }
  maps todo.getAllTodos
}
POST "/todos/create" {
  params {
    body description, categoryId, dueDate?
    query uuid?
  }
  maps todo.createTodo
}
`);
        assert.equal(
            hasErrors(loaded.diagnostics),
            false,
            loaded.diagnostics.map((d) => d.message).join('\n')
        );
        assert.equal(loaded.api?.file.operations.length, 2);
    });

    it('rejects maps onto an unknown operation', async () => {
        const loaded = await loadApi(`
import todo
GET "/todos/all" {
  params { query categoryId }
  maps todo.missing
}
`);
        assert.equal(hasErrors(loaded.diagnostics), true);
        assert.ok(
            loaded.diagnostics.some((d) => d.message.includes("Unknown operation 'todo.missing'"))
        );
    });

    it('rejects a missing domain param', async () => {
        const loaded = await loadApi(`
import todo
GET "/todos/all" {
  maps todo.getAllTodos
}
`);
        assert.equal(hasErrors(loaded.diagnostics), true);
        assert.ok(loaded.diagnostics.some((d) => d.message.includes("Missing param 'categoryId'")));
    });

    it('rejects a duplicate route', async () => {
        const loaded = await loadApi(`
import todo
GET "/todos/all" {
  params { query categoryId }
  maps todo.getAllTodos
}
GET "/todos/all" {
  params { query categoryId }
  maps todo.getAllTodos
}
`);
        assert.equal(hasErrors(loaded.diagnostics), true);
        assert.ok(
            loaded.diagnostics.some((d) => d.message.includes('Duplicate operation GET /todos/all'))
        );
    });

    it('rejects an extra param', async () => {
        const loaded = await loadApi(`
import todo
GET "/todos/all" {
  params { query categoryId, extra }
  maps todo.getAllTodos
}
`);
        assert.equal(hasErrors(loaded.diagnostics), true);
        assert.ok(
            loaded.diagnostics.some((d) => d.message.includes("Param 'extra' is not an input"))
        );
    });

    it('rejects path params', async () => {
        const loaded = await loadApi(`
import todo
GET "/todos/{id}" {
  params {
    path id
    query categoryId
  }
  maps todo.getAllTodos
}
`);
        assert.equal(hasErrors(loaded.diagnostics), true);
        assert.ok(
            loaded.diagnostics.some((d) => d.message.includes('Path params are not supported yet.'))
        );
    });

    it('rejects a missing maps clause', async () => {
        const loaded = await loadApi(`
import todo
GET "/todos/all" {
  params { query categoryId }
}
`);
        assert.equal(hasErrors(loaded.diagnostics), true);
        assert.ok(
            loaded.diagnostics.some((d) => d.message.includes('Operation must declare maps.'))
        );
    });

    it('rejects maps onto a module that is not imported', async () => {
        const loaded = await loadApi(`
GET "/todos/all" {
  params { query categoryId }
  maps todo.getAllTodos
}
`);
        assert.equal(hasErrors(loaded.diagnostics), true);
        assert.ok(
            loaded.diagnostics.some((d) => d.message.includes("Module 'todo' is not imported."))
        );
    });
});
