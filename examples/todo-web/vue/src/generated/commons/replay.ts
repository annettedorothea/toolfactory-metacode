import type { JournalRecord } from '../journal/journal.js';
import type { CommonsEffects } from './commonsEffects.js';
import { migrateBag } from '../../commons/migrate.js';
import { applyInitEffects } from './commands/init.js';
import type { InitBag, InitOutcome } from './commonsTypes.js';
import { applyLoadAppEffects } from './commands/loadApp.js';
import type { LoadAppBag, LoadAppOutcome } from './commonsTypes.js';
import { applyChangeFilterEffects } from './commands/changeFilter.js';
import type { ChangeFilterBag, ChangeFilterOutcome } from './commonsTypes.js';
import { applySelectCategoryEffects } from './commands/selectCategory.js';
import type { SelectCategoryBag, SelectCategoryOutcome } from './commonsTypes.js';

export async function replayAfterResolve(records: JournalRecord[], effects: CommonsEffects): Promise<void> {
    const MODULE = 'commons';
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

        if (migrated.command === 'init') {
            await applyInitEffects(
                outcome as InitOutcome,
                migrated.bag as InitBag,
                effects
            );
            continue;
        }
        if (migrated.command === 'loadApp') {
            await applyLoadAppEffects(
                outcome as LoadAppOutcome,
                migrated.bag as LoadAppBag,
                effects
            );
            continue;
        }
        if (migrated.command === 'changeFilter') {
            await applyChangeFilterEffects(
                outcome as ChangeFilterOutcome,
                migrated.bag as ChangeFilterBag,
                effects
            );
            continue;
        }
        if (migrated.command === 'selectCategory') {
            await applySelectCategoryEffects(
                outcome as SelectCategoryOutcome,
                migrated.bag as SelectCategoryBag,
                effects
            );
            continue;
        }
        throw new Error(`No replay handler for command '${migrated.command}'`);
    }
}
