import assert from 'node:assert/strict';
import { mkdtemp, readFile, writeFile } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { describe, it } from 'node:test';
import { loadMetacodePaths, hasErrors } from '../cli/load.js';
import { generateProject } from './generate.js';

describe('api generate', () => {
    it('writes a generic router and OpenAPI with module-qualified operationIds', async () => {
        const root = await mkdtemp(path.join(os.tmpdir(), 'metacode-api-gen-'));
        await writeFile(
            path.join(root, 'package.json'),
            JSON.stringify({ name: 'api-fixture', version: '0.0.1' })
        );
        await writeFile(
            path.join(root, 'todo.mcode'),
            `module todo
version v1
command createTodo(description: String) {
  on success {
  }
}
query getAllTodos(categoryId: String): { todoList: String[] } {
  todoList: String[] = compute
}
`
        );
        await writeFile(
            path.join(root, 'todo.api'),
            `import todo
base "/api"
openapi "todo.openapi.yaml"
info {
  title: "Todo API"
  version: "1"
}
GET "/todos/all" {
  params { query categoryId }
  maps todo.getAllTodos
  summary: "List todos"
}
POST "/todos/create" {
  params { body description }
  maps todo.createTodo
}
`
        );

        const loaded = await loadMetacodePaths([root]);
        assert.equal(
            hasErrors(loaded.diagnostics),
            false,
            loaded.diagnostics.map((d) => d.message).join('\n')
        );
        await generateProject({ projectRoot: root, modules: loaded.modules, api: loaded.api });

        const router = await readFile(path.join(root, 'src/generated/http/productHttp.ts'), 'utf8');
        assert.match(router, /GET \/api\/todos\/all/);
        assert.match(router, /ctx\.apis\.todo\.getAllTodos/);
        assert.match(router, /sendEmpty/);

        const yaml = await readFile(path.join(root, 'todo.openapi.yaml'), 'utf8');
        assert.match(yaml, /operationId: todo_getAllTodos/);
        assert.match(yaml, /operationId: todo_createTodo/);
        assert.match(yaml, /\/todos\/all:/);
    });

    it('coerces query params to the domain field type', async () => {
        const root = await mkdtemp(path.join(os.tmpdir(), 'metacode-api-coerce-'));
        await writeFile(
            path.join(root, 'package.json'),
            JSON.stringify({ name: 'api-fixture', version: '0.0.1' })
        );
        await writeFile(
            path.join(root, 'todo.mcode'),
            `module todo
version v1
query listTodos(done: Boolean, limit: Integer, q: String?): { todoList: String[] } {
  todoList: String[] = compute
}
`
        );
        await writeFile(
            path.join(root, 'todo.api'),
            `import todo
GET "/todos" {
  params { query done, limit, q? }
  maps todo.listTodos
}
`
        );

        const loaded = await loadMetacodePaths([root]);
        assert.equal(
            hasErrors(loaded.diagnostics),
            false,
            loaded.diagnostics.map((d) => d.message).join('\n')
        );
        await generateProject({ projectRoot: root, modules: loaded.modules, api: loaded.api });

        const router = await readFile(path.join(root, 'src/generated/http/productHttp.ts'), 'utf8');
        assert.match(router, /done: ctx\.url\.searchParams\.get\("done"\) === 'true'/);
        assert.match(router, /limit: Number\(ctx\.url\.searchParams\.get\("limit"\) \?\? ''\)/);
        assert.match(router, /q: ctx\.url\.searchParams\.get\("q"\) \?\? undefined/);
    });
});
