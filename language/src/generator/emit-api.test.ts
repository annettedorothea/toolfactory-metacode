import assert from 'node:assert/strict';
import { access, mkdir, mkdtemp, readFile, writeFile } from 'node:fs/promises';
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
        await writeFile(
            path.join(root, 'metacode.config.json'),
            JSON.stringify({ openapi: 'todo.openapi.yaml' })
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

        await assert.rejects(() => access(path.join(root, 'src/generated/http/productClient.ts')), {
            code: 'ENOENT'
        });
    });

    it('skips OpenAPI and the HTTP client when config keys are missing', async () => {
        const root = await mkdtemp(path.join(os.tmpdir(), 'metacode-api-noconfig-'));
        await writeFile(
            path.join(root, 'package.json'),
            JSON.stringify({ name: 'api-fixture', version: '0.0.1' })
        );
        await writeFile(
            path.join(root, 'todo.mcode'),
            `module todo
version v1
query getAllTodos(): { todoList: String[] } {
  todoList: String[] = compute
}
`
        );
        await writeFile(
            path.join(root, 'todo.api'),
            `import todo
GET "/todos/all" {
  maps todo.getAllTodos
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
        assert.match(router, /GET \/todos\/all/);
        await assert.rejects(() => access(path.join(root, 'todo.openapi.yaml')), {
            code: 'ENOENT'
        });
        await assert.rejects(() => access(path.join(root, 'src/generated/http/productClient.ts')), {
            code: 'ENOENT'
        });
    });

    it('writes the HTTP client to the client path', async () => {
        const root = await mkdtemp(path.join(os.tmpdir(), 'metacode-api-client-'));
        const clientRel = 'ui/productClient.ts';
        await mkdir(path.join(root, 'ui'));
        await writeFile(
            path.join(root, 'package.json'),
            JSON.stringify({ name: 'api-fixture', version: '0.0.1' })
        );
        await writeFile(
            path.join(root, 'tsconfig.json'),
            JSON.stringify({ compilerOptions: { lib: ['ES2022', 'DOM'] } })
        );
        await writeFile(
            path.join(root, 'todo.mcode'),
            `module todo
version v1
type Category {
  categoryId: String
  name: String
}
query getAllCategories(): { categories: Category[] } {
  categories: Category[] = compute
}
`
        );
        await writeFile(
            path.join(root, 'todo.api'),
            `import todo
GET "/categories" {
  maps todo.getAllCategories
}
`
        );
        await writeFile(
            path.join(root, 'metacode.config.json'),
            JSON.stringify({ client: clientRel })
        );

        const loaded = await loadMetacodePaths([root]);
        assert.equal(
            hasErrors(loaded.diagnostics),
            false,
            loaded.diagnostics.map((d) => d.message).join('\n')
        );
        await generateProject({ projectRoot: root, modules: loaded.modules, api: loaded.api });

        const client = await readFile(path.join(root, clientRel), 'utf8');
        assert.match(client, /export type Category = \{/);
        assert.match(client, /todoGetAllCategories\(\): Promise<\{ categories: Category\[\] \}>/);
        assert.match(client, /ProductHttpError/);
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

    it('rejects a client path outside a browser project', async () => {
        const root = await mkdtemp(path.join(os.tmpdir(), 'metacode-api-client-node-'));
        await writeFile(
            path.join(root, 'package.json'),
            JSON.stringify({ name: 'api-fixture', version: '0.0.1' })
        );
        await writeFile(
            path.join(root, 'tsconfig.json'),
            JSON.stringify({ compilerOptions: { lib: ['ES2022'] } })
        );
        await writeFile(
            path.join(root, 'todo.mcode'),
            `module todo
version v1
query getAllCategories(): { categories: String[] } {
  categories: String[] = compute
}
`
        );
        await writeFile(
            path.join(root, 'todo.api'),
            `import todo
GET "/categories" {
  maps todo.getAllCategories
}
`
        );
        await writeFile(
            path.join(root, 'metacode.config.json'),
            JSON.stringify({ client: 'src/generated/http/productClient.ts' })
        );

        const loaded = await loadMetacodePaths([root]);
        assert.equal(
            hasErrors(loaded.diagnostics),
            false,
            loaded.diagnostics.map((d) => d.message).join('\n')
        );
        await assert.rejects(
            () => generateProject({ projectRoot: root, modules: loaded.modules, api: loaded.api }),
            /browser project/
        );
    });

    it('rejects an OpenAPI path whose parent directory is missing', async () => {
        const root = await mkdtemp(path.join(os.tmpdir(), 'metacode-api-openapi-parent-'));
        await writeFile(
            path.join(root, 'package.json'),
            JSON.stringify({ name: 'api-fixture', version: '0.0.1' })
        );
        await writeFile(
            path.join(root, 'todo.mcode'),
            `module todo
version v1
query getAllTodos(): { todoList: String[] } {
  todoList: String[] = compute
}
`
        );
        await writeFile(
            path.join(root, 'todo.api'),
            `import todo
GET "/todos/all" {
  maps todo.getAllTodos
}
`
        );
        await writeFile(
            path.join(root, 'metacode.config.json'),
            JSON.stringify({ openapi: 'missing/openapi/todo.openapi.yaml' })
        );

        const loaded = await loadMetacodePaths([root]);
        assert.equal(
            hasErrors(loaded.diagnostics),
            false,
            loaded.diagnostics.map((d) => d.message).join('\n')
        );
        await assert.rejects(
            () => generateProject({ projectRoot: root, modules: loaded.modules, api: loaded.api }),
            /parent directory does not exist/
        );
    });

    it('emits path templates and PATCH in the router, OpenAPI, and client', async () => {
        const root = await mkdtemp(path.join(os.tmpdir(), 'metacode-api-path-'));
        const clientRel = 'ui/productClient.ts';
        await mkdir(path.join(root, 'ui'));
        await writeFile(
            path.join(root, 'package.json'),
            JSON.stringify({ name: 'api-fixture', version: '0.0.1' })
        );
        await writeFile(
            path.join(root, 'tsconfig.json'),
            JSON.stringify({ compilerOptions: { lib: ['ES2022', 'DOM'] } })
        );
        await writeFile(
            path.join(root, 'bookings.mcode'),
            `module bookings
version v1
query listBookingsForCustomer(customerId: String): { bookings: String[] } {
  bookings: String[] = compute
}
command updateBooking(bookingId: String, unitId: String?, checkIn: String?, checkOut: String?) {
  on success {
  }
}
`
        );
        await writeFile(
            path.join(root, 'bookings.api'),
            `import bookings
GET "/bookings/{customerId}" {
  params { path customerId }
  maps bookings.listBookingsForCustomer
}
PATCH "/bookings/{bookingId}" {
  params {
    path bookingId
    body unitId?, checkIn?, checkOut?
  }
  maps bookings.updateBooking
}
`
        );
        await writeFile(
            path.join(root, 'metacode.config.json'),
            JSON.stringify({ openapi: 'bookings.openapi.yaml', client: clientRel })
        );

        const loaded = await loadMetacodePaths([root]);
        assert.equal(
            hasErrors(loaded.diagnostics),
            false,
            loaded.diagnostics.map((d) => d.message).join('\n')
        );
        await generateProject({ projectRoot: root, modules: loaded.modules, api: loaded.api });

        const router = await readFile(path.join(root, 'src/generated/http/productHttp.ts'), 'utf8');
        assert.match(router, /matchProductPath\(ctx\.pathname, "\/bookings\/\{customerId\}"\)/);
        assert.match(router, /customerId: pathParams\["customerId"\] \?\? ''/);
        assert.match(router, /ctx\.method === "PATCH"/);
        assert.match(router, /bookingId: pathParams\["bookingId"\] \?\? ''/);

        const yaml = await readFile(path.join(root, 'bookings.openapi.yaml'), 'utf8');
        assert.match(yaml, /'\/bookings\/\{customerId\}':/);
        assert.match(yaml, /'\/bookings\/\{bookingId\}':/);
        assert.match(yaml, /in: path/);
        assert.match(yaml, /patch:/);

        const client = await readFile(path.join(root, clientRel), 'utf8');
        assert.match(client, /bookingsListBookingsForCustomer\(params: \{ customerId: string \}\)/);
        assert.match(client, /encodeURIComponent\(String\(params\.customerId\)\)/);
        assert.match(client, /encodeURIComponent\(String\(params\.bookingId\)\)/);
        assert.match(client, /"PATCH"/);
    });
});
