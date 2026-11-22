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
command pong(value: String) {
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
        ) as Array<{ toolName: string; binding: { path: string } }>;
        assert.equal(catalog.length, 2);
        const ping = catalog.find((t) => t.toolName === 'dev_alpha_ping');
        const pong = catalog.find((t) => t.toolName === 'dev_beta_pong');
        assert.ok(ping);
        assert.ok(pong);
        assert.equal(ping.binding.path, '/dev/execute/alpha/ping');
        assert.equal(pong.binding.path, '/dev/execute/beta/pong');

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

describe('emit product mcp catalog', () => {
    async function project(files: Record<string, string>): Promise<string> {
        const projectRoot = await mkdtemp(path.join(os.tmpdir(), 'metacode-productcat-'));
        await writeFile(
            path.join(projectRoot, 'package.json'),
            JSON.stringify({ name: 'productcat-fixture', version: '0.0.1' })
        );
        for (const [name, content] of Object.entries(files)) {
            await writeFile(path.join(projectRoot, name), content);
        }
        return projectRoot;
    }

    it('emits read-only tools for queries only, with title and description from the query', async () => {
        const projectRoot = await project({
            'demo.mcode': `module demo
version v1
type Item {
  description: String
}
effects {
  addItem(title: String)
}
command createItem(title: String) {
  on success {
    addItem
  }
}
query listItems(term: String, limit: Integer?): { items: Item[] } {
  title: "List items"
  description: "Find items whose description contains a term."
  items: Item[] = compute
}
query countItems(): { count: Integer } {
  count: Integer = compute
}
`,
            'metacode.config.json': JSON.stringify({
                productMcpCatalog: {
                    pathPrefix: '/execute',
                    modules: ['demo'],
                    out: './out/product/catalog.json'
                }
            })
        });
        const loaded = await loadMetacodePaths([projectRoot]);
        assert.deepEqual(
            loaded.diagnostics.filter((d) => d.severity === 1),
            []
        );
        await generateProject({ projectRoot, modules: loaded.modules });

        const catalog = JSON.parse(
            await readFile(path.join(projectRoot, 'out', 'product', 'catalog.json'), 'utf8')
        ) as Array<{
            toolName: string;
            title: string;
            description: string;
            annotations: Record<string, unknown>;
            inputSchema: { properties: Record<string, unknown>; required: string[] };
            binding: { method: string; path: string };
        }>;
        assert.deepEqual(
            catalog.map((t) => t.toolName),
            ['listItems', 'countItems']
        );
        const [list, count] = catalog;
        assert.equal(list.title, 'List items');
        assert.equal(list.description, 'Find items whose description contains a term.');
        assert.deepEqual(list.annotations, { readOnlyHint: true, openWorldHint: false });
        assert.deepEqual(Object.keys(list.inputSchema.properties), ['term', 'limit']);
        assert.deepEqual(list.inputSchema.required, ['term']);
        assert.deepEqual(list.binding, {
            kind: 'http',
            method: 'POST',
            path: '/execute/demo/listItems',
            params: { term: { in: 'body' }, limit: { in: 'body' } }
        });
        assert.equal(count.title, 'demo.countItems');
        assert.equal(count.description, 'Query demo/countItems.');

        const moduleJson = JSON.parse(
            await readFile(path.join(projectRoot, 'out', 'product', 'module.json'), 'utf8')
        ) as { serverName: string };
        assert.equal(moduleJson.serverName, 'toolfactory-mcp-demo');
    });

    it('rejects the same query name in two modules', async () => {
        const query = (name: string) => `module ${name}
version v1
query listItems(): { count: Integer } {
  count: Integer = compute
}
`;
        const projectRoot = await project({
            'a.mcode': query('a'),
            'b.mcode': query('b'),
            'metacode.config.json': JSON.stringify({
                productMcpCatalog: {
                    pathPrefix: '/execute',
                    modules: ['a', 'b'],
                    out: './out/catalog.json'
                }
            })
        });
        const loaded = await loadMetacodePaths([projectRoot]);
        await assert.rejects(
            generateProject({ projectRoot, modules: loaded.modules }),
            /listItems" exists in modules "a" and "b"/
        );
    });
});
