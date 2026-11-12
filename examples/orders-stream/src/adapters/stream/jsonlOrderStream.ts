import { createReadStream } from 'node:fs';
import { createInterface } from 'node:readline';
import type { OrdersDispatchDeps } from '../../generated/orders/dispatch.js';
import { writeProjectionCsv } from '../projection/writeProjectionCsv.js';

export type ParsedOrderLine = {
    orderId: string;
    kind: string;
    categoryId: string;
    amount: number;
};

export async function* readJsonlOrderLines(
    inputPath: string
): AsyncGenerator<ParsedOrderLine> {
    const rl = createInterface({
        input: createReadStream(inputPath, { encoding: 'utf8' }),
        crlfDelay: Infinity
    });

    for await (const raw of rl) {
        const line = raw.trim();
        if (line.length === 0) {
            continue;
        }
        try {
            const parsed: unknown = JSON.parse(line);
            if (
                parsed === null ||
                typeof parsed !== 'object' ||
                Array.isArray(parsed)
            ) {
                yield {
                    orderId: '',
                    kind: 'invalid',
                    categoryId: '',
                    amount: 0
                };
                continue;
            }
            const obj = parsed as Record<string, unknown>;
            const orderId = typeof obj.orderId === 'string' ? obj.orderId : '';
            const kind = typeof obj.kind === 'string' ? obj.kind : 'invalid';
            const categoryId =
                typeof obj.categoryId === 'string' ? obj.categoryId : '';
            const amount =
                typeof obj.amount === 'number' && Number.isFinite(obj.amount)
                    ? obj.amount
                    : 0;
            yield { orderId, kind, categoryId, amount };
        } catch {
            yield {
                orderId: '',
                kind: 'invalid',
                categoryId: '',
                amount: 0
            };
        }
    }
}

export type RunTransformOptions = {
    inputPath: string;
    outputCsvPath: string;
    deps: OrdersDispatchDeps;
    flushSpawn: () => Promise<void>;
};

export type RunTransformResult = {
    lines: number;
    outputCsvPath: string;
};

export async function runTransform(
    options: RunTransformOptions
): Promise<RunTransformResult> {
    let lines = 0;
    for await (const line of readJsonlOrderLines(options.inputPath)) {
        lines += 1;
        await options.deps.modules.orders.processOrderLine({
            orderId: line.orderId,
            kind: line.kind,
            categoryId: line.categoryId,
            amount: line.amount
        });
        await options.flushSpawn();
    }

    const { totals } = await options.deps.modules.orders.getProjection({});
    await writeProjectionCsv(totals, options.outputCsvPath);
    return { lines, outputCsvPath: options.outputCsvPath };
}
