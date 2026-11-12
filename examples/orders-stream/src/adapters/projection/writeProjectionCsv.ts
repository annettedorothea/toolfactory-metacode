import { mkdir, writeFile } from 'node:fs/promises';
import { dirname } from 'node:path';
import type { CategoryTotal } from '../../generated/orders/ordersTypes.js';

const HEADER = 'categoryId,purchaseCount,refundCount,cancelCount,revenue';

function csvEscape(value: string): string {
    if (/[",\n\r]/.test(value)) {
        return `"${value.replace(/"/g, '""')}"`;
    }
    return value;
}

export async function writeProjectionCsv(
    totals: CategoryTotal[],
    outputPath: string
): Promise<void> {
    const sorted = [...totals].sort((a, b) => a.categoryId.localeCompare(b.categoryId));
    const lines = [
        HEADER,
        ...sorted.map(
            (row) =>
                `${csvEscape(row.categoryId)},${row.purchaseCount},${row.refundCount},${row.cancelCount},${row.revenue}`
        )
    ];
    await mkdir(dirname(outputPath), { recursive: true });
    await writeFile(outputPath, `${lines.join('\n')}\n`, 'utf8');
}
