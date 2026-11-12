import type { JournalRecord } from '../journal/journal.js';
import type { LoggingEffects } from './loggingEffects.js';
import { migrateBag } from '../../logging/migrate.js';
import { applyLogEffects } from './commands/log.js';
import type { LogBag, LogOutcome } from './loggingTypes.js';

export async function replayAfterResolve(records: JournalRecord[], effects: LoggingEffects): Promise<void> {
    const MODULE = 'logging';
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

        if (migrated.command === 'log') {
            await applyLogEffects(
                outcome as LogOutcome,
                migrated.bag as LogBag,
                effects
            );
            continue;
        }
        throw new Error(`No replay handler for command '${migrated.command}'`);
    }
}
