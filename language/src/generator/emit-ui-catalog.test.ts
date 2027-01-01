import assert from 'node:assert/strict';
import { access, mkdir, mkdtemp, readFile, writeFile } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { describe, it } from 'node:test';
import { loadMetacodePaths, hasErrors } from '../cli/load.js';
import { generateProject } from './generate.js';
import type { UiCatalogDocument } from './emit-ui-catalog.js';

const todosMcode = `module todos
version v1
type TodoItem {
  id: String
  description: String
  done: Boolean
}
lookups {
  visibleTodos(): TodoItem[]
  draft(): String
}
query todoView(): {
  draft: String
  visibleTodos: TodoItem[]
  editingId: String
} {
  draft: String = lookups.draft
  visibleTodos: TodoItem[] = lookups.visibleTodos
  editingId: String = ""
}
command newTodoChanged(value: String) {
  on success {
  }
}
command newTodoKeyPressed(keyCode: Integer) {
  on success {
  }
}
command createTodo() {
  on success {
  }
}
command deleteTodo(todoId: String) {
  on success {
  }
}
command changeFilter(filter: String) {
  on success {
  }
}
`;

const todosUi = `import todos
state {
  todoView
}
form newTodo {
  textField description {
    value from todoView.draft
    on input -> todos.newTodoChanged(value from event.value)
    on keydown -> todos.newTodoKeyPressed(keyCode from event.keyCode)
  }
  on submit -> todos.createTodo
}
list todo from todoView.visibleTodos {
  if todoView.editingId == todo.id {
    button saveTodo {
      on click -> todos.createTodo
    }
  }
  button deleteTodo {
    on click -> todos.deleteTodo(todoId from todo.id)
  }
}
button filterAll {
  on click -> todos.changeFilter(filter from "all")
}
`;

async function writeUiProject(root: string): Promise<void> {
    await writeFile(
        path.join(root, 'package.json'),
        JSON.stringify({ name: 'ui-catalog-fixture', version: '0.0.1' })
    );
    await writeFile(
        path.join(root, 'tsconfig.json'),
        JSON.stringify({ compilerOptions: { lib: ['ES2022', 'DOM'] } })
    );
    await mkdir(path.join(root, 'src', 'ui', 'generated'), { recursive: true });
    await writeFile(path.join(root, 'todos.mcode'), todosMcode);
    await writeFile(path.join(root, 'todos.ui'), todosUi);
}

describe('emit ui catalog', () => {
    it('writes the catalog only when metacode.config.json sets uiCatalog', async () => {
        const root = await mkdtemp(path.join(os.tmpdir(), 'metacode-ui-catalog-'));
        await writeUiProject(root);
        await mkdir(path.join(root, 'out'));
        await writeFile(
            path.join(root, 'metacode.config.json'),
            JSON.stringify({ uiCatalog: 'out/todo.ui-catalog.json' })
        );

        const loaded = await loadMetacodePaths([root]);
        assert.equal(
            hasErrors(loaded.diagnostics),
            false,
            loaded.diagnostics.map((d) => d.message).join('\n')
        );
        await generateProject({
            projectRoot: root,
            modules: loaded.modules,
            uis: loaded.uis
        });

        const catalogText = await readFile(path.join(root, 'out', 'todo.ui-catalog.json'), 'utf8');
        assert.match(catalogText, /"allowedEvents": \["input", "change", "keydown"\]/);
        const catalog = JSON.parse(catalogText) as UiCatalogDocument;
        assert.deepEqual(
            catalog.catalogs.map((entry) => entry.id),
            ['todos']
        );
        const todos = catalog.catalogs[0]!;
        const form = todos.controls.find((control) => control.id === 'newTodo');
        assert.equal(form?.kind, 'form');
        assert.deepEqual(
            form?.fields?.map((field) => field.name),
            ['description']
        );
        const description = todos.controls.find((control) => control.id === 'newTodo.description');
        assert.equal(description?.kind, 'textField');
        assert.deepEqual(
            description?.events.map((event) => event.event),
            ['input', 'keydown']
        );
        assert.deepEqual(description?.display, [{ attr: 'value', from: 'todoView.draft' }]);
        assert.deepEqual(description?.events[1]?.agentParams, [
            { name: 'keyCode', from: 'event.keyCode', type: 'Integer' }
        ]);
        const submit = form?.events.find((event) => event.event === 'submit');
        assert.deepEqual(submit?.agentParams, []);
        const deleteTodo = todos.controls.find((control) => control.id === 'deleteTodo');
        assert.equal(deleteTodo?.list?.name, 'todo');
        assert.equal(deleteTodo?.list?.itemKey, 'id');
        assert.equal(deleteTodo?.locator.itemAttr, 'data-item-id');
        assert.deepEqual(deleteTodo?.events[0]?.agentParams, [
            {
                name: 'todoId',
                from: 'todo.id',
                type: 'String',
                list: 'todo',
                itemKey: 'id'
            }
        ]);
        const saveTodo = todos.controls.find((control) => control.id === 'saveTodo');
        assert.deepEqual(saveTodo?.if, [
            { left: 'todoView.editingId', op: '==', right: 'todo.id' }
        ]);
        const filterAll = todos.controls.find((control) => control.id === 'filterAll');
        assert.deepEqual(filterAll?.events[0]?.bindings, [
            { param: 'filter', from: { kind: 'literal', value: 'all' } }
        ]);
        assert.deepEqual(filterAll?.events[0]?.agentParams, []);
        const todoView = catalog.queries.find((query) => query.name === 'todoView');
        assert.equal(todoView?.module, 'todos');
        const visible = todoView?.fields.find((field) => field.name === 'visibleTodos');
        assert.equal(visible?.type, 'TodoItem[]');
        assert.equal(visible?.items?.name, 'TodoItem');
        assert.ok(visible?.items?.fields.some((field) => field.name === 'id'));
        await access(path.join(root, 'src/ui/generated/bindUi.ts'));
        await access(path.join(root, 'src/ui/generated/view.ts'));
        await access(path.join(root, 'src/ui/generated/preview.ts'));
        await access(path.join(root, 'src/ui/generated/queries.ts'));
    });

    it('skips the catalog without uiCatalog', async () => {
        const root = await mkdtemp(path.join(os.tmpdir(), 'metacode-ui-catalog-skip-'));
        await writeUiProject(root);
        const loaded = await loadMetacodePaths([root]);
        const result = await generateProject({
            projectRoot: root,
            modules: loaded.modules,
            uis: loaded.uis
        });
        assert.ok(!result.written.some((file) => file.endsWith('todo.ui-catalog.json')));
        await assert.rejects(() => access(path.join(root, 'todo.ui-catalog.json')), {
            code: 'ENOENT'
        });
        await access(path.join(root, 'src/ui/generated/bindUi.ts'));
    });

    it('rejects a uiCatalog path whose parent directory is missing', async () => {
        const root = await mkdtemp(path.join(os.tmpdir(), 'metacode-ui-catalog-parent-'));
        await writeUiProject(root);
        await writeFile(
            path.join(root, 'metacode.config.json'),
            JSON.stringify({ uiCatalog: 'missing/ui/todo.ui-catalog.json' })
        );
        const loaded = await loadMetacodePaths([root]);
        await assert.rejects(
            () =>
                generateProject({
                    projectRoot: root,
                    modules: loaded.modules,
                    uis: loaded.uis
                }),
            /parent directory does not exist/
        );
    });
});
