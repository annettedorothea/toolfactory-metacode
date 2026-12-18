import assert from 'node:assert/strict';
import { mkdtemp, readFile, writeFile } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { describe, it } from 'node:test';
import { loadMetacodePaths } from '../cli/load.js';
import {
    buildNamedSchemas,
    buildOperationSchemas,
    emitOperationSchemas
} from './emit-operation-schemas.js';
import { generateProject } from './generate.js';
import { buildModuleModel } from './module-model.js';

describe('emit operationSchemas', () => {
    it('builds named and operation schemas from commands and queries', async () => {
        const projectRoot = await mkdtemp(path.join(os.tmpdir(), 'metacode-opschema-'));
        await writeFile(
            path.join(projectRoot, 'package.json'),
            JSON.stringify({ name: 'opschema-fixture', version: '0.0.1' })
        );
        await writeFile(
            path.join(projectRoot, 'demo.mcode'),
            `module demo
version v1

type Item {
  id: String
  title: String
  createdAt: DateTime
}

effects {
  addItem(id: String, title: String): Item
}

command createItem(title: String, note: String?): { item: Item } {
  pin id: String
  on success {
    addItem item: Item
  }
}

command deleteItem(itemId: String) {
}

query getItem(itemId: String): { item: Item } {
  item: Item = compute
}
`
        );

        const loaded = await loadMetacodePaths([projectRoot]);
        const model = buildModuleModel(loaded.modules[0]!);
        const namedSchemas = buildNamedSchemas(model);
        const operationSchemas = buildOperationSchemas(model);

        assert.deepEqual(namedSchemas.Item, {
            type: 'object',
            properties: {
                id: { type: 'string' },
                title: { type: 'string' },
                createdAt: { type: 'string', format: 'date-time' }
            },
            required: ['id', 'title', 'createdAt']
        });

        assert.deepEqual(operationSchemas.createItem?.input, {
            type: 'object',
            properties: {
                title: { type: 'string' },
                note: { type: 'string' }
            },
            required: ['title']
        });
        assert.deepEqual(operationSchemas.createItem?.output, {
            type: 'object',
            properties: {
                item: { $ref: '#/components/schemas/Item' }
            },
            required: ['item']
        });

        assert.deepEqual(operationSchemas.deleteItem?.input, {
            type: 'object',
            properties: {
                itemId: { type: 'string' }
            },
            required: ['itemId']
        });
        assert.equal(operationSchemas.deleteItem?.output, undefined);

        assert.deepEqual(operationSchemas.getItem?.output, {
            type: 'object',
            properties: {
                item: { $ref: '#/components/schemas/Item' }
            },
            required: ['item']
        });

        assert.match(emitOperationSchemas(model), /export const namedSchemas/);
        assert.match(emitOperationSchemas(model), /export const operationSchemas/);

        await generateProject({ projectRoot, modules: loaded.modules });
        const written = await readFile(
            path.join(projectRoot, 'src', 'generated', 'demo', 'operationSchemas.ts'),
            'utf8'
        );
        assert.match(written, /"#\/components\/schemas\/Item"/);
        assert.match(written, /"createItem"/);
        assert.match(written, /"deleteItem"/);
        assert.match(written, /"format": "date-time"/);
    });
});
