import type { JournalRecord } from '../journal/journal.js';
import type { TodoEffects } from './todoEffects.js';
import { migrateBag } from '../../todo/migrate.js';
import { applyCreateCategoryEffects } from './commands/createCategory.js';
import type { CreateCategoryBag, CreateCategoryOutcome } from './todoTypes.js';
import { applyCreateTodoEffects } from './commands/createTodo.js';
import type { CreateTodoBag, CreateTodoOutcome } from './todoTypes.js';

export async function replayBeforeEffects(
    records: JournalRecord[],
    effects: TodoEffects
): Promise<void> {
    const successful = records.filter(
        (r) => r.stage === 'beforeEffects' && r.error === undefined && r.outcome !== undefined
    );

    for (const record of successful) {
        const migrated = migrateBag(record.command, record.version, record.bag);
        const outcome = record.outcome!;

        if (migrated.command === 'createCategory') {
            await applyCreateCategoryEffects(
                outcome as CreateCategoryOutcome,
                migrated.bag as CreateCategoryBag,
                effects
            );
            continue;
        }
        if (migrated.command === 'createTodo') {
            await applyCreateTodoEffects(
                outcome as CreateTodoOutcome,
                migrated.bag as CreateTodoBag,
                effects
            );
            continue;
        }
        throw new Error(`No replay handler for command '${migrated.command}'`);
    }
}
