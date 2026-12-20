import assert from 'node:assert/strict';
import { mkdtemp, writeFile } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { describe, it } from 'node:test';
import { URI } from 'langium';
import { NodeFileSystem } from 'langium/node';
import { createMetacodeServices } from './metacode-module.js';
import { isApiFile } from './generated/ast.js';

const TODO_MCODE = `module todo
version v1
command createTodo(description: String) {
  on success {
  }
}
query getAllTodos(categoryId: String): { todoList: String[] } {
  todoList: String[] = compute
}
`;

describe('api definition', () => {
    it('goes to the imported module and mapped command or query', async () => {
        const root = await mkdtemp(path.join(os.tmpdir(), 'metacode-api-def-'));
        const mcodePath = path.join(root, 'todo.mcode');
        const apiPath = path.join(root, 'todo.api');
        await writeFile(mcodePath, TODO_MCODE);
        await writeFile(
            apiPath,
            `import todo
GET "/todos/all" {
  params { query categoryId }
  maps todo.getAllTodos
}
POST "/todos/create" {
  params { body description }
  maps todo.createTodo
}
`
        );

        const { shared, MetacodeApi } = createMetacodeServices(NodeFileSystem);
        const mcodeDoc = await shared.workspace.LangiumDocuments.getOrCreateDocument(
            URI.file(mcodePath)
        );
        const apiDoc = await shared.workspace.LangiumDocuments.getOrCreateDocument(
            URI.file(apiPath)
        );
        await shared.workspace.DocumentBuilder.build([mcodeDoc, apiDoc], { validation: true });

        const apiText = apiDoc.textDocument.getText();
        const importOffset = apiText.indexOf('import todo') + 'import '.length;
        const importLinks = await MetacodeApi.lsp.DefinitionProvider?.getDefinition(apiDoc, {
            textDocument: { uri: apiDoc.uri.toString() },
            position: apiDoc.textDocument.positionAt(importOffset)
        });
        assert.equal(importLinks?.length, 1);
        assert.equal(importLinks?.[0]?.targetUri, mcodeDoc.uri.toString());

        const queryOffset = apiText.indexOf('getAllTodos') + 1;
        const queryLinks = await MetacodeApi.lsp.DefinitionProvider?.getDefinition(apiDoc, {
            textDocument: { uri: apiDoc.uri.toString() },
            position: apiDoc.textDocument.positionAt(queryOffset)
        });
        assert.equal(queryLinks?.length, 1);
        assert.equal(queryLinks?.[0]?.targetUri, mcodeDoc.uri.toString());
        const queryRange = queryLinks![0]!.targetSelectionRange;
        assert.equal(
            mcodeDoc.textDocument
                .getText()
                .slice(
                    mcodeDoc.textDocument.offsetAt(queryRange.start),
                    mcodeDoc.textDocument.offsetAt(queryRange.end)
                ),
            'getAllTodos'
        );

        const commandOffset = apiText.indexOf('createTodo') + 1;
        const commandLinks = await MetacodeApi.lsp.DefinitionProvider?.getDefinition(apiDoc, {
            textDocument: { uri: apiDoc.uri.toString() },
            position: apiDoc.textDocument.positionAt(commandOffset)
        });
        assert.equal(commandLinks?.length, 1);
        assert.equal(commandLinks?.[0]?.targetUri, mcodeDoc.uri.toString());
        const commandRange = commandLinks![0]!.targetSelectionRange;
        assert.equal(
            mcodeDoc.textDocument
                .getText()
                .slice(
                    mcodeDoc.textDocument.offsetAt(commandRange.start),
                    mcodeDoc.textDocument.offsetAt(commandRange.end)
                ),
            'createTodo'
        );

        assert.equal(isApiFile(apiDoc.parseResult.value), true);
    });
});
