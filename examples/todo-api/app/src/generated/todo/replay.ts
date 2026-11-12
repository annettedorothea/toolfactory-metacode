import type { JournalRecord } from '../journal/journal.js';
import type { TodoEffects } from './todoEffects.js';
import { migrateBag } from '../../todo/migrate.js';
import { applyCreateCategoryEffects } from './commands/createCategory.js';
import type { CreateCategoryBag, CreateCategoryOutcome } from './todoTypes.js';
import { applyUpdateCategoryEffects } from './commands/updateCategory.js';
import type { UpdateCategoryBag, UpdateCategoryOutcome } from './todoTypes.js';
import { applyDeleteCategoryEffects } from './commands/deleteCategory.js';
import type { DeleteCategoryBag, DeleteCategoryOutcome } from './todoTypes.js';
import { applyNotifyTodoCreatedEffects } from './commands/notifyTodoCreated.js';
import type { NotifyTodoCreatedBag, NotifyTodoCreatedOutcome } from './todoTypes.js';
import { applyCreateTodoEffects } from './commands/createTodo.js';
import type { CreateTodoBag, CreateTodoOutcome } from './todoTypes.js';
import { applyToggleTodoEffects } from './commands/toggleTodo.js';
import type { ToggleTodoBag, ToggleTodoOutcome } from './todoTypes.js';
import { applyToggleAllEffects } from './commands/toggleAll.js';
import type { ToggleAllBag, ToggleAllOutcome } from './todoTypes.js';
import { applyUpdateTodoEffects } from './commands/updateTodo.js';
import type { UpdateTodoBag, UpdateTodoOutcome } from './todoTypes.js';
import { applyDeleteTodoEffects } from './commands/deleteTodo.js';
import type { DeleteTodoBag, DeleteTodoOutcome } from './todoTypes.js';
import { applyClearDoneEffects } from './commands/clearDone.js';
import type { ClearDoneBag, ClearDoneOutcome } from './todoTypes.js';

export async function replayAfterResolve(records: JournalRecord[], effects: TodoEffects): Promise<void> {
    const MODULE = 'todo';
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

        if (migrated.command === 'createCategory') {
            await applyCreateCategoryEffects(
                outcome as CreateCategoryOutcome,
                migrated.bag as CreateCategoryBag,
                effects
            );
            continue;
        }
        if (migrated.command === 'updateCategory') {
            await applyUpdateCategoryEffects(
                outcome as UpdateCategoryOutcome,
                migrated.bag as UpdateCategoryBag,
                effects
            );
            continue;
        }
        if (migrated.command === 'deleteCategory') {
            await applyDeleteCategoryEffects(
                outcome as DeleteCategoryOutcome,
                migrated.bag as DeleteCategoryBag,
                effects
            );
            continue;
        }
        if (migrated.command === 'notifyTodoCreated') {
            await applyNotifyTodoCreatedEffects(
                outcome as NotifyTodoCreatedOutcome,
                migrated.bag as NotifyTodoCreatedBag,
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
        if (migrated.command === 'toggleTodo') {
            await applyToggleTodoEffects(
                outcome as ToggleTodoOutcome,
                migrated.bag as ToggleTodoBag,
                effects
            );
            continue;
        }
        if (migrated.command === 'toggleAll') {
            await applyToggleAllEffects(
                outcome as ToggleAllOutcome,
                migrated.bag as ToggleAllBag,
                effects
            );
            continue;
        }
        if (migrated.command === 'updateTodo') {
            await applyUpdateTodoEffects(
                outcome as UpdateTodoOutcome,
                migrated.bag as UpdateTodoBag,
                effects
            );
            continue;
        }
        if (migrated.command === 'deleteTodo') {
            await applyDeleteTodoEffects(
                outcome as DeleteTodoOutcome,
                migrated.bag as DeleteTodoBag,
                effects
            );
            continue;
        }
        if (migrated.command === 'clearDone') {
            await applyClearDoneEffects(
                outcome as ClearDoneOutcome,
                migrated.bag as ClearDoneBag,
                effects
            );
            continue;
        }
        throw new Error(`No replay handler for command '${migrated.command}'`);
    }
}
