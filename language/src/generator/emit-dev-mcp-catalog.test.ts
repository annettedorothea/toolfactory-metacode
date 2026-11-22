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
  itemId: String = compute
}
`
        );

        const outCatalog = path.join(projectRoot, 'out', 'catalog.json');
        await writeFile(
            path.join(projectRoot, 'metacode.config.json'),
            JSON.stringify({
                devMcpCatalog: {
                    pathPrefix: '/dev/execute',
                    modules: ['demo'],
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
            auth: string;
            inputSchema: {
                properties: Record<string, unknown>;
                required: string[];
            };
            binding: { method: string; path: string; params: Record<string, { in: string }> };
        }>;

        assert.equal(catalog.length, 2);
        const create = catalog.find((t) => t.toolName === 'dev_demo_createItem');
        assert.ok(create);
        assert.equal(create.title, 'Dev: demo.createItem');
        assert.match(create.description, /Dev execute demo\/createItem/);
        assert.equal(create.annotations, undefined);
        assert.equal(create.auth, 'public');
        assert.deepEqual(create.inputSchema.required, ['title']);
        assert.ok(create.inputSchema.properties.title);
        assert.ok(create.inputSchema.properties.itemId);
        assert.ok(create.inputSchema.properties.id);
        assert.ok(create.inputSchema.properties.timestamp);
        assert.equal(create.binding.method, 'POST');
        assert.equal(create.binding.path, '/dev/execute/demo/createItem');
        assert.equal(create.binding.params.itemId.in, 'body');
        assert.equal(create.binding.params.title.in, 'body');

        const list = catalog.find((t) => t.toolName === 'dev_demo_listItems');
        assert.ok(list);
        assert.equal(list.binding.path, '/dev/execute/demo/listItems');

        const moduleJson = JSON.parse(
            await readFile(path.join(projectRoot, 'out', 'module.json'), 'utf8')
        ) as { serverName: string; catalog: string; resolveCredential?: string };
        assert.equal(moduleJson.serverName, 'toolfactory-mcp-demo-dev');
        assert.equal(moduleJson.catalog, './catalog.json');
        assert.equal(moduleJson.resolveCredential, undefined);
    });

    it('emits tools from all listed modules with module-prefixed tool names', async () => {
        const projectRoot = await mkdtemp(path.join(os.tmpdir(), 'metacode-multicat-'));
        await writeFile(
            path.join(projectRoot, 'package.json'),
            JSON.stringify({ name: 'multicat-fixture', version: '0.0.1' })
        );
        await writeFile(
            path.join(projectRoot, 'alpha.mcode'),
            `module alpha
version v1
command ping() {
}
`
        );
        await writeFile(
            path.join(projectRoot, 'beta.mcode'),
            `module beta
version v1
command pong(value: String, count: Integer, ratio: Float) {
}
`
        );
        await writeFile(
            path.join(projectRoot, 'metacode.config.json'),
            JSON.stringify({
                devMcpCatalog: {
                    pathPrefix: '/dev/execute',
                    modules: ['alpha', 'beta'],
                    out: './out/catalog.json'
                }
            })
        );

        const loaded = await loadMetacodePaths([projectRoot]);
        await generateProject({ projectRoot, modules: loaded.modules });

        const catalog = JSON.parse(
            await readFile(path.join(projectRoot, 'out', 'catalog.json'), 'utf8')
        ) as Array<{
            toolName: string;
            binding: { path: string };
            inputSchema: { properties: Record<string, { type?: string }> };
        }>;
        assert.equal(catalog.length, 2);
        const ping = catalog.find((t) => t.toolName === 'dev_alpha_ping');
        const pong = catalog.find((t) => t.toolName === 'dev_beta_pong');
        assert.ok(ping);
        assert.ok(pong);
        assert.equal(ping.binding.path, '/dev/execute/alpha/ping');
        assert.equal(pong.binding.path, '/dev/execute/beta/pong');
        assert.equal(pong.inputSchema.properties.count?.type, 'integer');
        assert.equal(pong.inputSchema.properties.ratio?.type, 'number');

        const moduleJson = JSON.parse(
            await readFile(path.join(projectRoot, 'out', 'module.json'), 'utf8')
        ) as { serverName: string };
        assert.equal(moduleJson.serverName, 'toolfactory-mcp-alpha-beta-dev');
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
  echoResult: Echo = gateways.echo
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
                    modules: ['demo'],
                    out: './out/dev/catalog.json'
                },
                simulationMcpCatalog: {
                    pathPrefix: '/dev/execute',
                    modules: ['demo'],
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
        const devCreate = devCatalog.find((t) => t.toolName === 'dev_demo_createItem');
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
        const simCreate = simCatalog.find((t) => t.toolName === 'sim_demo_createItem');
        assert.ok(simCreate);
        assert.equal(simCreate.title, 'Sim: demo.createItem');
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
