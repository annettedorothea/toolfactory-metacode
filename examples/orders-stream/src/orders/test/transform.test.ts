import assert from 'node:assert/strict';
import { readFile, mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, it } from 'node:test';
import { createOrdersRuntime } from '../../adapters/deps.js';
import { runTransform } from '../../adapters/stream/jsonlOrderStream.js';

const samplePath = join(
    dirname(fileURLToPath(import.meta.url)),
    '../../../data/sample.orders.jsonl'
);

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
            assert.equal(
                csv,
                [
                    'categoryId,purchaseCount,refundCount,cancelCount,revenue',
                    'books,7,2,2,94.49',
                    'food,6,1,2,40',
                    'gadgets,6,2,2,328',
                    'home,5,2,1,180',
                    ''
                ].join('\n')
            );
        } finally {
            await rm(dir, { recursive: true, force: true });
        }
    });
});
