import { resolve } from 'node:path';
import { createOrdersRuntime } from '../deps.js';
import { runTransform } from '../stream/jsonlOrderStream.js';

async function main(): Promise<void> {
    const inputPath = resolve(process.argv[2] ?? 'data/sample.orders.jsonl');
    const outputCsvPath = resolve(process.argv[3] ?? 'out/projection.csv');
    const runtime = createOrdersRuntime();
    const result = await runTransform({
        inputPath,
        outputCsvPath,
        deps: runtime.deps,
        flushSpawn: runtime.flushSpawn
    });
    const alerts = runtime.alerts();
    console.log(`processed ${result.lines} lines`);
    console.log(`projection: ${result.outputCsvPath}`);
    if (alerts.length > 0) {
        console.log('alerts:');
        for (const alert of alerts) {
            console.log(`  ${alert.kind} ${alert.orderId}`);
        }
    }
}

main().catch((err) => {
    console.error(err);
    process.exitCode = 1;
});
