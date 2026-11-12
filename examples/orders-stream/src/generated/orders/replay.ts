import type { JournalRecord } from '../journal/journal.js';
import type { OrdersEffects } from './ordersEffects.js';
import { migrateBag } from '../../orders/migrate.js';
import { applyProcessOrderLineEffects } from './commands/processOrderLine.js';
import type { ProcessOrderLineBag, ProcessOrderLineOutcome } from './ordersTypes.js';
import { applyNotifyAlertEffects } from './commands/notifyAlert.js';
import type { NotifyAlertBag, NotifyAlertOutcome } from './ordersTypes.js';

export async function replayAfterResolve(records: JournalRecord[], effects: OrdersEffects): Promise<void> {
    const MODULE = 'orders';
    const failedIds = new Set(
        records
            .filter((r) => r.error !== undefined && typeof (r.bag as { id?: unknown }).id === 'string')
            .map((r) => (r.bag as { id: string }).id)
    );
    const committedIds = new Set(
        records
            .filter(
                (r) =>
                    r.stage === 'beforeReturn' &&
                    r.module === MODULE &&
                    r.error === undefined &&
                    typeof (r.bag as { id?: unknown }).id === 'string'
            )
            .map((r) => (r.bag as { id: string }).id)
            .filter((id) => !failedIds.has(id))
    );
    const successful = records.filter(
        (r) =>
            r.stage === 'afterResolve' &&
            r.module === MODULE &&
            r.command !== undefined &&
            r.error === undefined &&
            r.outcome !== undefined &&
            typeof (r.bag as { id?: unknown }).id === 'string' &&
            committedIds.has((r.bag as { id: string }).id)
    );

    for (const record of successful) {
        const migrated = migrateBag(record.command!, record.bagVersion, record.bag);
        const outcome = record.outcome!;

        if (migrated.command === 'processOrderLine') {
            await applyProcessOrderLineEffects(
                outcome as ProcessOrderLineOutcome,
                migrated.bag as ProcessOrderLineBag,
                effects
            );
            continue;
        }
        if (migrated.command === 'notifyAlert') {
            await applyNotifyAlertEffects(
                outcome as NotifyAlertOutcome,
                migrated.bag as NotifyAlertBag,
                effects
            );
            continue;
        }
        throw new Error(`No replay handler for command '${migrated.command}'`);
    }
}
