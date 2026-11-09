import assert from 'node:assert/strict';
import { mkdtemp, readFile, writeFile } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { describe, it } from 'node:test';
import { loadMetacodePaths } from '../cli/load.js';
import { generateProject } from './generate.js';

describe('emit dev mcp catalog', () => {
    it('emits only when metacode.config.json has devMcpCatalog', async () => {
        const projectRoot = await mkdtemp(path.join(os.tmpdir(), 'metacode-devcat-'));
        await writeFile(
            path.join(projectRoot, 'package.json'),
            JSON.stringify({ name: 'devcat-fixture', version: '0.0.1' })
        );
        await writeFile(
            path.join(projectRoot, 'demo.mcode'),
            `module demo
version v1
effects {
  addItem(itemId: String)
}
command createItem(title: String): { itemId: String } {
  pin itemId: String
  on success {
    addItem itemId: String
  }
}
query listItems(): { itemId: String } {
  set itemId: String
}
`
        );

        const outCatalog = path.join(projectRoot, 'out', 'catalog.json');
        await writeFile(
            path.join(projectRoot, 'metacode.config.json'),
            JSON.stringify({
                devMcpCatalog: {
                    pathPrefix: '/dev/execute',
                    module: 'demo',
                    out: './out/catalog.json'
                }
            })
        );

        const loaded = await loadMetacodePaths([projectRoot]);
        await generateProject({ projectRoot, modules: loaded.modules });

        const catalog = JSON.parse(await readFile(outCatalog, 'utf8')) as Array<{
            toolName: string;
            title: string;
            description: string;
            annotations?: Record<string, unknown>;
            inputSchema: {
                properties: Record<string, unknown>;
                required: string[];
            };
            binding: { method: string; path: string; params: Record<string, { in: string }> };
        }>;

        assert.equal(catalog.length, 2);
        const create = catalog.find((t) => t.toolName === 'dev_createItem');
        assert.ok(create);
        assert.equal(create.title, 'Dev: createItem');
        assert.match(create.description, /Dev execute demo\/createItem/);
        assert.equal(create.annotations, undefined);
        assert.deepEqual(create.inputSchema.required, ['title']);
        assert.ok(create.inputSchema.properties.title);
        assert.ok(create.inputSchema.properties.itemId);
        assert.ok(create.inputSchema.properties.id);
        assert.ok(create.inputSchema.properties.timestamp);
        assert.equal(create.binding.method, 'POST');
        assert.equal(create.binding.path, '/dev/execute/demo/createItem');
        assert.equal(create.binding.params.itemId.in, 'body');
        assert.equal(create.binding.params.title.in, 'body');

        const list = catalog.find((t) => t.toolName === 'dev_listItems');
        assert.ok(list);
        assert.equal(list.binding.path, '/dev/execute/demo/listItems');

        const moduleJson = JSON.parse(
            await readFile(path.join(projectRoot, 'out', 'module.json'), 'utf8')
        ) as { serverName: string; catalog: string; resolveCredential?: string };
        assert.equal(moduleJson.serverName, 'toolfactory-mcp-demo-dev');
        assert.equal(moduleJson.catalog, './catalog.json');
        assert.equal(moduleJson.resolveCredential, undefined);
    });

    it('emits simulation catalog with required gateway stubs and omits stubs from dev', async () => {
        const projectRoot = await mkdtemp(path.join(os.tmpdir(), 'metacode-simcat-'));
        await writeFile(
            path.join(projectRoot, 'package.json'),
            JSON.stringify({ name: 'simcat-fixture', version: '0.0.1' })
        );
        await writeFile(
            path.join(projectRoot, 'demo.mcode'),
            `module demo
version v1
type Echo {
  value: String
}
gateways {
  echo(title: String): Echo
}
command createItem(title: String): { itemId: String } {
  gateway echo echoResult: Echo
  pin itemId: String
  on success {
  }
}
`
        );

        await writeFile(
            path.join(projectRoot, 'metacode.config.json'),
            JSON.stringify({
                devMcpCatalog: {
                    pathPrefix: '/dev/execute',
                    module: 'demo',
                    out: './out/dev/catalog.json'
                },
                simulationMcpCatalog: {
                    pathPrefix: '/dev/execute',
                    module: 'demo',
                    out: './out/sim/catalog.json'
                }
            })
        );

        const loaded = await loadMetacodePaths([projectRoot]);
        await generateProject({ projectRoot, modules: loaded.modules });

        const devCatalog = JSON.parse(
            await readFile(path.join(projectRoot, 'out', 'dev', 'catalog.json'), 'utf8')
        ) as Array<{
            toolName: string;
            inputSchema: { properties: Record<string, unknown>; required: string[] };
        }>;
        const devCreate = devCatalog.find((t) => t.toolName === 'dev_createItem');
        assert.ok(devCreate);
        assert.equal(devCreate.inputSchema.properties.echoResult, undefined);
        assert.deepEqual(devCreate.inputSchema.required, ['title']);

        const simCatalog = JSON.parse(
            await readFile(path.join(projectRoot, 'out', 'sim', 'catalog.json'), 'utf8')
        ) as Array<{
            toolName: string;
            title: string;
            description: string;
            inputSchema: { properties: Record<string, unknown>; required: string[] };
            binding: { path: string; params: Record<string, { in: string }> };
        }>;
        const simCreate = simCatalog.find((t) => t.toolName === 'sim_createItem');
        assert.ok(simCreate);
        assert.equal(simCreate.title, 'Sim: createItem');
        assert.match(simCreate.description, /METACODE_SIMULATION=1/);
        assert.ok(simCreate.inputSchema.properties.echoResult);
        assert.deepEqual(simCreate.inputSchema.required, ['title', 'echoResult']);
        assert.equal(simCreate.binding.path, '/dev/execute/demo/createItem');
        assert.equal(simCreate.binding.params.echoResult.in, 'body');

        const moduleJson = JSON.parse(
            await readFile(path.join(projectRoot, 'out', 'sim', 'module.json'), 'utf8')
        ) as { serverName: string; catalog: string };
        assert.equal(moduleJson.serverName, 'toolfactory-mcp-demo-sim');
        assert.equal(moduleJson.catalog, './catalog.json');
    });

    it('skips emit without config', async () => {
        const projectRoot = await mkdtemp(path.join(os.tmpdir(), 'metacode-nodevcat-'));
        await writeFile(
            path.join(projectRoot, 'package.json'),
            JSON.stringify({ name: 'nodevcat-fixture', version: '0.0.1' })
        );
        await writeFile(
            path.join(projectRoot, 'demo.mcode'),
            `module demo
version v1
command ping() {
}
`
        );
        const loaded = await loadMetacodePaths([projectRoot]);
        const result = await generateProject({ projectRoot, modules: loaded.modules });
        assert.ok(!result.written.some((p) => p.endsWith(`${path.sep}catalog.json`)));
    });
});
