import assert from 'node:assert/strict';
import { mkdtemp, writeFile } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { describe, it } from 'node:test';
import { loadMetacodePaths, hasErrors } from './cli/load.js';

const MCODE = `module todos
version v1
command deleteTodo(todoId: String) {
  on success {
  }
}
command clearDone() {
  on success {
  }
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
type TodoItem {
  id: String
  description: String
  done: Boolean
}
lookups {
  visibleTodos(): TodoItem[]
}
query todoView(): {
  draft: String
  allDone: Boolean
  editingId: String
  visibleTodos: TodoItem[]
} {
  draft: String = "x"
  allDone: Boolean = false
  editingId: String = ""
  visibleTodos: TodoItem[] = lookups.visibleTodos
}
`;

async function loadUi(ui: string) {
    const root = await mkdtemp(path.join(os.tmpdir(), 'metacode-ui-'));
    await writeFile(path.join(root, 'todos.mcode'), MCODE);
    await writeFile(path.join(root, 'todo.ui'), ui);
    return loadMetacodePaths([root]);
}

describe('ui validator', () => {
    it('accepts controls mapped onto commands with explicit sources', async () => {
        const loaded = await loadUi(`
import todos
flavour vanilla
textField draft {
  on input -> todos.newTodoChanged(value from event.value)
  on keydown -> todos.newTodoKeyPressed(keyCode from event.keyCode)
}
button deleteTodo(todoId: String) {
  on click -> todos.deleteTodo(todoId from control.todoId)
}
button clearDone {
  on click -> todos.clearDone
}
form newTodo {
  textField description {
    on input -> todos.newTodoChanged(value from event.value)
  }
  datePicker dueDate {
    on input -> todos.newTodoChanged(value from event.value)
  }
  on submit -> todos.createTodo
}
form editTodo(todoId: String) {
  textField description {
    on input -> todos.newTodoChanged(value from event.value)
  }
}
`);
        assert.equal(
            hasErrors(loaded.diagnostics),
            false,
            loaded.diagnostics.map((d) => d.message).join('\n')
        );
        assert.equal(loaded.uis[0]?.file.nodes.length, 5);
    });

    it('rejects a mapping onto a query', async () => {
        const loaded = await loadUi(`
import todos
button list {
  on click -> todos.todoView
}
`);
        assert.equal(hasErrors(loaded.diagnostics), true);
        assert.ok(
            loaded.diagnostics.some((d) => d.message.includes("Cannot map query 'todos.todoView'"))
        );
    });

    it('rejects a missing command binding', async () => {
        const loaded = await loadUi(`
import todos
button deleteTodo(todoId: String) {
  on click -> todos.deleteTodo
}
`);
        assert.equal(hasErrors(loaded.diagnostics), true);
        assert.ok(loaded.diagnostics.some((d) => d.message.includes("Missing binding 'todoId'")));
    });

    it('rejects form sources outside a form', async () => {
        const loaded = await loadUi(`
import todos
button save {
  on click -> todos.newTodoChanged(value from form.description)
}
`);
        assert.equal(hasErrors(loaded.diagnostics), true);
        assert.ok(
            loaded.diagnostics.some((d) =>
                d.message.includes('form.description is only valid inside a form')
            )
        );
    });

    it('accepts list, if, custom, and query display bindings', async () => {
        const loaded = await loadUi(`
import todos
flavour vanilla
form newTodo {
  textField description {
    value from todoView.draft
    on input -> todos.newTodoChanged(value from event.value)
  }
  on submit -> todos.createTodo
}
list todo from todoView.visibleTodos {
  checkbox toggleTodo {
    checked from todo.done
    on change -> todos.deleteTodo(todoId from todo.id)
  }
  if todoView.editingId == todo.id {
    textField edited {
      value from todoView.draft
      on input -> todos.newTodoChanged(value from event.value)
    }
  }
  if todoView.editingId != todo.id {
    custom todoItem {
      on dblclick -> todos.deleteTodo(todoId from todo.id)
    }
  }
}
`);
        assert.equal(
            hasErrors(loaded.diagnostics),
            false,
            loaded.diagnostics.map((d) => d.message).join('\n')
        );
    });

    it('rejects a list whose source is not an array', async () => {
        const loaded = await loadUi(`
import todos
list todo from todoView.draft {
  button clearDone {
    on click -> todos.clearDone
  }
}
`);
        assert.equal(hasErrors(loaded.diagnostics), true);
        assert.ok(loaded.diagnostics.some((d) => d.message.includes('is not an array')));
    });

    it('accepts change and event.value on a custom control', async () => {
        const loaded = await loadUi(`
import todos
custom unitSelect {
  on change -> todos.newTodoChanged(value from event.value)
}
`);
        assert.equal(
            hasErrors(loaded.diagnostics),
            false,
            loaded.diagnostics.map((d) => d.message).join('\n')
        );
    });

    it('accepts a display-only custom without events or label', async () => {
        const loaded = await loadUi(`
import todos
custom loadingBadge {
}
`);
        assert.equal(
            hasErrors(loaded.diagnostics),
            false,
            loaded.diagnostics.map((d) => d.message).join('\n')
        );
    });

    it('accepts a custom label from a query field', async () => {
        const loaded = await loadUi(`
import todos
custom itemsLeft {
  label from todoView.draft
}
`);
        assert.equal(
            hasErrors(loaded.diagnostics),
            false,
            loaded.diagnostics.map((d) => d.message).join('\n')
        );
    });

    it('rejects an unknown display path', async () => {
        const loaded = await loadUi(`
import todos
textField draft {
  value from todoView.missing
  on input -> todos.newTodoChanged(value from event.value)
}
`);
        assert.equal(hasErrors(loaded.diagnostics), true);
        assert.ok(
            loaded.diagnostics.some((d) =>
                d.message.includes("Unknown or unsupported path 'todoView.missing'")
            )
        );
    });

    it('rejects a control name that is already declared in a sibling .ui file', async () => {
        const root = await mkdtemp(path.join(os.tmpdir(), 'metacode-ui-dup-'));
        await writeFile(path.join(root, 'todos.mcode'), MCODE);
        await writeFile(
            path.join(root, 'todos.ui'),
            `import todos
button clearDone {
  on click -> todos.clearDone
}
`
        );
        await writeFile(
            path.join(root, 'commons.ui'),
            `import todos
button clearDone {
  on click -> todos.clearDone
}
`
        );
        const loaded = await loadMetacodePaths([root]);
        assert.equal(hasErrors(loaded.diagnostics), true);
        assert.ok(
            loaded.diagnostics.some((d) => d.message.includes("Duplicate control 'clearDone' in '"))
        );
    });

    it('accepts nested object paths and truthy object if', async () => {
        const root = await mkdtemp(path.join(os.tmpdir(), 'metacode-ui-nested-'));
        await writeFile(
            path.join(root, 'commons.mcode'),
            `module commons
version v1
type ErrorLookup {
  error: CatchError?
}
lookups {
  loading(): Boolean
  error(): ErrorLookup
}
query shellView(): {
  loading: Boolean
  error: CatchError?
} {
  loading: Boolean = lookups.loading
  found: ErrorLookup = lookups.error
  error: CatchError = found.error
}
`
        );
        await writeFile(
            path.join(root, 'commons.ui'),
            `import commons
if shellView.loading {
  custom loadingBadge {
  }
}
if shellView.error {
  custom errorBanner {
    label from shellView.error.message
  }
}
`
        );
        const loaded = await loadMetacodePaths([root]);
        assert.equal(
            hasErrors(loaded.diagnostics),
            false,
            loaded.diagnostics.map((d) => d.message).join('\n')
        );
    });

    it('rejects a module that is not imported', async () => {
        const loaded = await loadUi(`
button clearDone {
  on click -> todos.clearDone
}
`);
        assert.equal(hasErrors(loaded.diagnostics), true);
        assert.ok(
            loaded.diagnostics.some((d) => d.message.includes("Module 'todos' is not imported."))
        );
    });
});
