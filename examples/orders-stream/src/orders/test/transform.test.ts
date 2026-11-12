import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { readFile, mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, it } from 'node:test';
import { createOrdersRuntime } from '../../adapters/deps.js';
import { runTransform } from '../../adapters/stream/jsonlOrderStream.js';

const here = dirname(fileURLToPath(import.meta.url));
const packageRoot = join(here, '../../..');
const samplePath = join(packageRoot, 'data/sample.orders.jsonl');
const expectedCsvPath = join(packageRoot, 'data/expected.projection.csv');

async function expectedCsv(): Promise<string> {
    return readFile(expectedCsvPath, 'utf8');
}

describe('orders stream transform', () => {
    it('projects sample jsonl to csv with alerts for refund and cancel', async () => {
        const dir = await mkdtemp(join(tmpdir(), 'orders-stream-'));
        const csvPath = join(dir, 'projection.csv');
        try {
            const runtime = createOrdersRuntime();
            const result = await runTransform({
                inputPath: samplePath,
                outputCsvPath: csvPath,
                deps: runtime.deps,
                flushSpawn: runtime.flushSpawn
            });

            assert.equal(result.lines, 41);

            const totals = runtime.store.totals();
            assert.deepEqual(totals, [
                {
                    categoryId: 'books',
                    purchaseCount: 7,
                    refundCount: 2,
                    cancelCount: 2,
                    revenue: 94.49
                },
                {
                    categoryId: 'food',
                    purchaseCount: 6,
                    refundCount: 1,
                    cancelCount: 2,
                    revenue: 40
                },
                {
                    categoryId: 'gadgets',
                    purchaseCount: 6,
                    refundCount: 2,
                    cancelCount: 2,
                    revenue: 328
                },
                {
                    categoryId: 'home',
                    purchaseCount: 5,
                    refundCount: 2,
                    cancelCount: 1,
                    revenue: 180
                }
            ]);

            const alerts = runtime.alerts();
            assert.equal(alerts.length, 14);
            assert.ok(alerts.some((a) => a.kind === 'refund' && a.orderId === 'o4'));
            assert.ok(alerts.some((a) => a.kind === 'cancel' && a.orderId === 'o5'));

            const csv = await readFile(csvPath, 'utf8');
            assert.equal(csv, await expectedCsv());
        } finally {
            await rm(dir, { recursive: true, force: true });
        }
    });

    it('cli start writes the same projection csv', async () => {
        const dir = await mkdtemp(join(tmpdir(), 'orders-stream-cli-'));
        const csvPath = join(dir, 'projection.csv');
        try {
            await new Promise<void>((resolve, reject) => {
                const child = spawn(
                    process.execPath,
                    [join(packageRoot, 'out/adapters/cli/start.js'), samplePath, csvPath],
                    { cwd: packageRoot, stdio: ['ignore', 'pipe', 'pipe'] }
                );
                let stderr = '';
                child.stderr.on('data', (chunk) => {
                    stderr += String(chunk);
                });
                child.on('error', reject);
                child.on('exit', (code) => {
                    if (code === 0) resolve();
                    else reject(new Error(`cli exited ${code}: ${stderr}`));
                });
            });
            const csv = await readFile(csvPath, 'utf8');
            assert.equal(csv, await expectedCsv());
        } finally {
            await rm(dir, { recursive: true, force: true });
        }
    });
});
