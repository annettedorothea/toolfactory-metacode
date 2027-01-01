import assert from 'node:assert/strict';
import { mkdtemp, writeFile } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { describe, it } from 'node:test';
import { URI } from 'langium';
import { NodeFileSystem } from 'langium/node';
import { createMetacodeServices } from './metacode-module.js';
import { isUiFile } from './generated/ast.js';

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
  visibleTodos: TodoItem[]
} {
  draft: String = "x"
  visibleTodos: TodoItem[] = compute
}
`;

describe('ui definition', () => {
    it('goes to commands, queries, query fields, and list item fields', async () => {
        const root = await mkdtemp(path.join(os.tmpdir(), 'metacode-ui-def-'));
        const mcodePath = path.join(root, 'todos.mcode');
        const uiPath = path.join(root, 'todo.ui');
        await writeFile(mcodePath, TODOS_MCODE);
        await writeFile(
            uiPath,
            `import todos
state {
  todoView
}
button clear {
  on click -> todos.deleteTodo
}
custom leftover {
  label from todoView.draft
}
list todo from todoView.visibleTodos {
  if todo.done == true {
    button deleteTodo {
      on click -> todos.deleteTodo(todoId from todo.id)
    }
  }
}
`
        );

        const { shared, MetacodeUi } = createMetacodeServices(NodeFileSystem);
        const mcodeDoc = await shared.workspace.LangiumDocuments.getOrCreateDocument(
            URI.file(mcodePath)
        );
        const uiDoc = await shared.workspace.LangiumDocuments.getOrCreateDocument(URI.file(uiPath));
        await shared.workspace.DocumentBuilder.build([mcodeDoc, uiDoc], { validation: true });

        const uiText = uiDoc.textDocument.getText();
        const mcodeText = mcodeDoc.textDocument.getText();

        const commandOffset = uiText.indexOf('deleteTodo') + 1;
        const commandLinks = await MetacodeUi.lsp.DefinitionProvider?.getDefinition(uiDoc, {
            textDocument: { uri: uiDoc.uri.toString() },
            position: uiDoc.textDocument.positionAt(commandOffset)
        });
        assert.equal(commandLinks?.length, 1);
        assert.equal(commandLinks?.[0]?.targetUri, mcodeDoc.uri.toString());
        assert.equal(selectedText(mcodeDoc, commandLinks![0]!.targetSelectionRange), 'deleteTodo');

        const queryOffset = uiText.indexOf('todoView.draft') + 1;
        const queryLinks = await MetacodeUi.lsp.DefinitionProvider?.getDefinition(uiDoc, {
            textDocument: { uri: uiDoc.uri.toString() },
            position: uiDoc.textDocument.positionAt(queryOffset)
        });
        assert.equal(queryLinks?.length, 1);
        assert.equal(queryLinks?.[0]?.targetUri, mcodeDoc.uri.toString());
        assert.equal(selectedText(mcodeDoc, queryLinks![0]!.targetSelectionRange), 'todoView');

        const fieldOffset = uiText.indexOf('todoView.draft') + 'todoView.'.length + 1;
        const fieldLinks = await MetacodeUi.lsp.DefinitionProvider?.getDefinition(uiDoc, {
            textDocument: { uri: uiDoc.uri.toString() },
            position: uiDoc.textDocument.positionAt(fieldOffset)
        });
        assert.equal(fieldLinks?.length, 1);
        assert.equal(fieldLinks?.[0]?.targetUri, mcodeDoc.uri.toString());
        assert.equal(selectedText(mcodeDoc, fieldLinks![0]!.targetSelectionRange), 'draft');

        const listQueryOffset = uiText.indexOf('from todoView.visibleTodos') + 'from '.length + 1;
        const listQueryLinks = await MetacodeUi.lsp.DefinitionProvider?.getDefinition(uiDoc, {
            textDocument: { uri: uiDoc.uri.toString() },
            position: uiDoc.textDocument.positionAt(listQueryOffset)
        });
        assert.equal(listQueryLinks?.length, 1);
        assert.equal(selectedText(mcodeDoc, listQueryLinks![0]!.targetSelectionRange), 'todoView');

        const itemFieldOffset = uiText.indexOf('todo.done') + 'todo.'.length + 1;
        const itemFieldLinks = await MetacodeUi.lsp.DefinitionProvider?.getDefinition(uiDoc, {
            textDocument: { uri: uiDoc.uri.toString() },
            position: uiDoc.textDocument.positionAt(itemFieldOffset)
        });
        assert.equal(itemFieldLinks?.length, 1);
        assert.equal(itemFieldLinks?.[0]?.targetUri, mcodeDoc.uri.toString());
        assert.equal(selectedText(mcodeDoc, itemFieldLinks![0]!.targetSelectionRange), 'done');

        assert.equal(isUiFile(uiDoc.parseResult.value), true);
        assert.equal(mcodeText.includes('query todoView'), true);
    });
});

function selectedText(
    document: {
        textDocument: {
            getText(): string;
            offsetAt(position: { line: number; character: number }): number;
        };
    },
    range: { start: { line: number; character: number }; end: { line: number; character: number } }
): string {
    const text = document.textDocument.getText();
    return text.slice(
        document.textDocument.offsetAt(range.start),
        document.textDocument.offsetAt(range.end)
    );
}
