import assert from 'node:assert/strict';
import { access, mkdir, mkdtemp, readFile, writeFile } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { describe, it } from 'node:test';
import { loadMetacodePaths, hasErrors } from '../cli/load.js';
import { generateProject } from './generate.js';

describe('ui generate', () => {
    it('writes vanilla controls, binder, and preview', async () => {
        const root = await mkdtemp(path.join(os.tmpdir(), 'metacode-ui-gen-'));
        await writeFile(
            path.join(root, 'package.json'),
            JSON.stringify({ name: 'ui-fixture', version: '0.0.1' })
        );
        await writeFile(
            path.join(root, 'tsconfig.json'),
            JSON.stringify({
                compilerOptions: { lib: ['ES2022', 'DOM'] }
            })
        );
        await mkdir(path.join(root, 'src', 'ui', 'generated'), { recursive: true });
        await writeFile(
            path.join(root, 'todos.mcode'),
            `module todos
version v1
command deleteTodo(todoId: String) {
  on success {
  }
}
command clearDone() {
  on success {
  }
}
type TodoItem {
  id: String
  done: Boolean
}
lookups {
  visibleTodos(): TodoItem[]
}
query todoView(): {
  draft: String
  itemsLeftLabel: String
  visibleTodos: TodoItem[]
} {
  draft: String = "x"
  itemsLeftLabel: String = "1 item left"
  visibleTodos: TodoItem[] = lookups.visibleTodos
}
`
        );
        await writeFile(
            path.join(root, 'todo.ui'),
            `import todos
state {
  todoView
}
button deleteTodo(todoId: String) {
  on click -> todos.deleteTodo(todoId from control.todoId)
}
button clearDone {
  on click -> todos.clearDone
}
custom itemsLeft {
  label from todoView.itemsLeftLabel
}
custom todoItem {
  on click -> todos.clearDone
  on dblclick -> todos.clearDone
}
list todo from todoView.visibleTodos {
  checkbox toggleTodo {
    checked from todo.done
    on change -> todos.deleteTodo(todoId from todo.id)
  }
}
form newTodo {
  textField description {
    value from todoView.draft
    on input -> todos.clearDone
  }
  on submit -> todos.clearDone
}
`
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

        await assert.rejects(() => access(path.join(root, 'src/ui/generated/controls.ts')));
        await assert.rejects(() =>
            access(path.join(root, 'src/ui/generated/forms/newTodoSlots.ts'))
        );
        const bind = await readFile(path.join(root, 'src/ui/generated/bindUi.ts'), 'utf8');
        const preview = await readFile(path.join(root, 'src/ui/generated/preview.ts'), 'utf8');
        const queries = await readFile(path.join(root, 'src/ui/generated/queries.ts'), 'utf8');
        const view = await readFile(path.join(root, 'src/ui/generated/view.ts'), 'utf8');
        assert.match(bind, /modules.todos.deleteTodo/);
        assert.match(bind, /modules.todos.clearDone\(\{\}\)/);
        assert.match(bind, /itemField/);
        assert.match(bind, /scheduleClick/);
        assert.match(preview, /readUiQueries/);
        assert.match(preview, /ui-preview-queries/);
        assert.match(queries, /todos.todoView/);
        assert.match(queries, /metacodeUiQueries/);
        assert.match(queries, /attachUiQueries/);
        assert.match(preview, /renderUiCatalog/);
        assert.match(preview, /renderPreviewCatalog/);
        assert.match(preview, /ui-preview-journal/);
        assert.match(preview, /uiCatalogs/);
        assert.match(view, /export function renderUiView/);
        assert.match(view, /export function renderUiCatalog/);
        assert.match(view, /data-list="todo"/);
        assert.match(view, /todoView.visibleTodos/);
        assert.match(view, /todoView.itemsLeftLabel/);
        assert.match(view, /from '\.\.\/controls\/itemsLeft\.js'/);
        assert.match(view, /itemsLeft\(\{ views,/);
        assert.match(view, /<hr>/);
        const textField = await readFile(path.join(root, 'src/ui/widgets/textField.ts'), 'utf8');
        assert.match(textField, /export function textField/);
        assert.doesNotMatch(textField, /data-widget/);
        await assert.rejects(() => access(path.join(root, 'src/ui/widgets/custom.ts')));
        await assert.rejects(() => access(path.join(root, 'src/ui/widgets/index.ts')));
        const deleteTodo = await readFile(path.join(root, 'src/ui/controls/deleteTodo.ts'), 'utf8');
        assert.match(deleteTodo, /export function deleteTodo/);
        assert.match(deleteTodo, /data-param-todo-id/);
        const todoItem = await readFile(path.join(root, 'src/ui/controls/todoItem.ts'), 'utf8');
        assert.match(todoItem, /from '\.\.\/widgets\/attrs\.js'/);
        assert.doesNotMatch(todoItem, /widgets\/custom/);
        const description = await readFile(
            path.join(root, 'src/ui/controls/newTodo.description.ts'),
            'utf8'
        );
        assert.match(description, /export function newTodoDescription/);
        await assert.rejects(() => access(path.join(root, 'src/ui/uikit.css')));
        assert.match(view, /toggleTodo\(\{ views, checked:/);
        assert.match(view, /renderNewTodo\(/);
        assert.match(view, /data-item-id=/);
        assert.match(view, /data-item-done=/);
        assert.doesNotMatch(view, /data-query-/);
        assert.doesNotMatch(view, /categoryItem/);
        assert.doesNotMatch(view, /htmlToggleTodo/);
        const layout = await readFile(path.join(root, 'src/ui/forms/newTodo.ts'), 'utf8');
        assert.match(layout, /renderNewTodo/);
        assert.match(layout, /newTodoDescription\(\{ value: args.description \}\)/);
        assert.match(layout, /<button type="submit">newTodo<\/button>/);
        assert.match(layout, /views\?:/);
        assert.doesNotMatch(layout, /slots/);
    });

    it('merges sibling .ui catalogs into one binder and preview', async () => {
        const root = await mkdtemp(path.join(os.tmpdir(), 'metacode-ui-multi-'));
        await writeFile(
            path.join(root, 'package.json'),
            JSON.stringify({ name: 'ui-fixture', version: '0.0.1' })
        );
        await writeFile(
            path.join(root, 'tsconfig.json'),
            JSON.stringify({
                compilerOptions: { lib: ['ES2022', 'DOM'] }
            })
        );
        await mkdir(path.join(root, 'src', 'ui', 'generated'), { recursive: true });
        await writeFile(
            path.join(root, 'todos.mcode'),
            `module todos
version v1
command clearDone() {
  on success {
  }
}
query todoView(): {
  itemsLeftLabel: String
} {
  itemsLeftLabel: String = "1 item left"
}
`
        );
        await writeFile(
            path.join(root, 'commons.mcode'),
            `module commons
version v1
command changeFilter(filter: String) {
  on success {
  }
}
query routeView(): {
  filter: String
} {
  filter: String = "all"
}
`
        );
        await writeFile(
            path.join(root, 'todos.ui'),
            `import todos
state {
  todoView
}
button clearDone {
  on click -> todos.clearDone
}
`
        );
        await writeFile(
            path.join(root, 'commons.ui'),
            `import commons
state {
  routeView
}
button all {
  on click -> commons.changeFilter(filter from "all")
}
`
        );

        const loaded = await loadMetacodePaths([root]);
        assert.equal(
            hasErrors(loaded.diagnostics),
            false,
            loaded.diagnostics.map((d) => d.message).join('\n')
        );
        assert.equal(loaded.uis.length, 2);
        await generateProject({
            projectRoot: root,
            modules: loaded.modules,
            uis: loaded.uis
        });

        const bind = await readFile(path.join(root, 'src/ui/generated/bindUi.ts'), 'utf8');
        const preview = await readFile(path.join(root, 'src/ui/generated/preview.ts'), 'utf8');
        const queries = await readFile(path.join(root, 'src/ui/generated/queries.ts'), 'utf8');
        const view = await readFile(path.join(root, 'src/ui/generated/view.ts'), 'utf8');
        assert.match(bind, /modules.todos.clearDone/);
        assert.match(bind, /modules.commons.changeFilter/);
        assert.match(preview, /"commons", "todos"/);
        assert.match(queries, /commons.routeView/);
        assert.match(queries, /todos.todoView/);
        assert.match(view, /case "commons"/);
        assert.match(view, /case "todos"/);
    });
});
