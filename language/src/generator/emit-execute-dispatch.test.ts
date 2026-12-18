import assert from 'node:assert/strict';
import { mkdtemp, readFile, writeFile } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { describe, it } from 'node:test';
import { loadMetacodePaths } from '../cli/load.js';
import { generateProject } from './generate.js';

describe('emit execute and dispatch', () => {
    it('emits execute*, CallOptions, pin skips, and module dispatch', async () => {
        const projectRoot = await mkdtemp(path.join(os.tmpdir(), 'metacode-execute-'));
        await writeFile(
            path.join(projectRoot, 'package.json'),
            JSON.stringify({ name: 'execute-fixture', version: '0.0.1' })
        );
        const mcodePath = path.join(projectRoot, 'demo.mcode');
        await writeFile(
            mcodePath,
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
        const loaded = await loadMetacodePaths([projectRoot]);
        assert.equal(loaded.modules.length, 1);
        await generateProject({ projectRoot, modules: loaded.modules });

        const createItem = await readFile(
            path.join(projectRoot, 'src/generated/demo/commands/createItem.ts'),
            'utf8'
        );
        assert.match(createItem, /export type CreateItemCallOptions/);
        assert.match(createItem, /credential\?: string/);
        assert.match(createItem, /credential: options\?\.credential/);
        assert.match(createItem, /const journal = journalWriter\(deps, /);
        const journalSrc = await readFile(
            path.join(projectRoot, 'src/generated/journal/journal.ts'),
            'utf8'
        );
        assert.match(journalSrc, /bag: bagForJournal\(bag, deps\)/);
        assert.match(createItem, /pins\?: \{/);
        assert.match(createItem, /itemId\?: string/);
        assert.match(createItem, /export async function executeCreateItem\(/);
        assert.match(createItem, /options\?: CreateItemCallOptions/);
        assert.match(createItem, /if \(bag\.itemId === undefined\)/);
        assert.match(createItem, /return executeCreateItem\(bag, deps\);/);
        assert.match(createItem, /await applyCreateItemEffects\(/);

        const bagForJournalSrc = await readFile(
            path.join(projectRoot, 'src/generated/utils/bagForJournal.ts'),
            'utf8'
        );
        assert.match(bagForJournalSrc, /export const REDACTED_CREDENTIAL = 'XXXXXX'/);
        assert.match(bagForJournalSrc, /export function bagForJournal/);

        const listItems = await readFile(
            path.join(projectRoot, 'src/generated/demo/queries/listItems.ts'),
            'utf8'
        );
        assert.match(listItems, /export async function executeListItems\(/);
        assert.match(listItems, /return executeListItems\(bag, deps\);/);

        const dispatch = await readFile(
            path.join(projectRoot, 'src/generated/demo/dispatch.ts'),
            'utf8'
        );
        assert.match(dispatch, /export async function dispatch\(/);
        assert.match(dispatch, /op === 'createItem'/);
        assert.match(dispatch, /executeCreateItem\(bag as CreateItemBag, deps\)/);
        assert.match(dispatch, /op === 'listItems'/);
        assert.match(dispatch, /executeListItems\(bag as ListItemsBag, deps\)/);
    });

    it('uses gateway stubs only on /dev/execute and calls the gateway otherwise', async () => {
        const projectRoot = await mkdtemp(path.join(os.tmpdir(), 'metacode-gw-stub-'));
        await writeFile(
            path.join(projectRoot, 'package.json'),
            JSON.stringify({ name: 'gw-stub-fixture', version: '0.0.1' })
        );
        await writeFile(
            path.join(projectRoot, 'demo.mcode'),
            `module demo
version v1
type Echo {
  value: String
}
gateways {
  echo(input: String): Echo
}
command shout(input: String): { out: String } {
  result: Echo = gateways.echo
  out: String = compute
  on success {
  }
}
`
        );
        const loaded = await loadMetacodePaths([projectRoot]);
        assert.equal(loaded.modules.length, 1);
        await generateProject({ projectRoot, modules: loaded.modules });

        const shout = await readFile(
            path.join(projectRoot, 'src/generated/demo/commands/shout.ts'),
            'utf8'
        );
        assert.match(shout, /gateway stub only allowed on \/dev\/execute: result/);
        assert.match(shout, /if \(bag\.result !== undefined\)/);
        assert.match(shout, /if \(!deps\.devExecute\)/);
        assert.match(shout, /bag\.result = await deps\.gateways\.echo\(bag\.input!\)/);
    });

    it('emits literal and bare bag-path assigns without compute hooks', async () => {
        const projectRoot = await mkdtemp(path.join(os.tmpdir(), 'metacode-assign-lit-'));
        await writeFile(
            path.join(projectRoot, 'package.json'),
            JSON.stringify({ name: 'assign-lit-fixture', version: '0.0.1' })
        );
        await writeFile(
            path.join(projectRoot, 'demo.mcode'),
            `module demo
version v1
type Wrap {
  value: String
}
gateways {
  load(): Wrap
}
command start(label: String): { flag: Boolean copied: String nested: String } {
  wrap: Wrap = gateways.load
  flag: Boolean = false
  copied: String = label
  nested: String = wrap.value
  on success {
  }
}
`
        );
        const loaded = await loadMetacodePaths([projectRoot]);
        assert.equal(loaded.diagnostics.filter((d) => d.severity === 1).length, 0);
        await generateProject({ projectRoot, modules: loaded.modules });
        const start = await readFile(
            path.join(projectRoot, 'src/generated/demo/commands/start.ts'),
            'utf8'
        );
        assert.match(start, /bag\.flag = false;/);
        assert.match(start, /bag\.copied = bag\.label;/);
        assert.match(start, /bag\.nested = bag\.wrap!\.value;/);
        assert.doesNotMatch(start, /computeFlag|computeCopied|computeNested/);
        const iface = await readFile(
            path.join(projectRoot, 'src/generated/demo/startFunctions.ts'),
            'utf8'
        );
        assert.doesNotMatch(iface, /computeFlag|computeCopied|computeNested/);
        assert.doesNotMatch(iface, /resolveOutcome/);
        assert.match(start, /outcome = 'success';/);
        assert.doesNotMatch(start, /resolveOutcome/);
    });
});
