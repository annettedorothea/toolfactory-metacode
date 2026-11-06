import type { JournalRecord } from '../journal/journal.js';
import type { TodoClientEffects } from './todoClientEffects.js';
import { migrateBag } from '../../todoClient/migrate.js';
import { applyInitEffects } from './commands/init.js';
import type { InitBag, InitOutcome } from './todoClientTypes.js';
import { applyLoadTodosEffects } from './commands/loadTodos.js';
import type { LoadTodosBag, LoadTodosOutcome } from './todoClientTypes.js';
import { applyEnsureCategoryEffects } from './commands/ensureCategory.js';
import type { EnsureCategoryBag, EnsureCategoryOutcome } from './todoClientTypes.js';
import { applyLoadTodosReadyEffects } from './commands/loadTodosReady.js';
import type { LoadTodosReadyBag, LoadTodosReadyOutcome } from './todoClientTypes.js';
import { applyChangeFilterEffects } from './commands/changeFilter.js';
import type { ChangeFilterBag, ChangeFilterOutcome } from './todoClientTypes.js';
import { applyNewTodoChangedEffects } from './commands/newTodoChanged.js';
import type { NewTodoChangedBag, NewTodoChangedOutcome } from './todoClientTypes.js';
import { applyNewTodoKeyPressedEffects } from './commands/newTodoKeyPressed.js';
import type { NewTodoKeyPressedBag, NewTodoKeyPressedOutcome } from './todoClientTypes.js';
import { applyCreateTodoEffects } from './commands/createTodo.js';
import type { CreateTodoBag, CreateTodoOutcome } from './todoClientTypes.js';
import { applyToggleTodoEffects } from './commands/toggleTodo.js';
import type { ToggleTodoBag, ToggleTodoOutcome } from './todoClientTypes.js';
import { applyToggleAllEffects } from './commands/toggleAll.js';
import type { ToggleAllBag, ToggleAllOutcome } from './todoClientTypes.js';
import { applyEditTodoEffects } from './commands/editTodo.js';
import type { EditTodoBag, EditTodoOutcome } from './todoClientTypes.js';
import { applyEditedTodoChangedEffects } from './commands/editedTodoChanged.js';
import type { EditedTodoChangedBag, EditedTodoChangedOutcome } from './todoClientTypes.js';
import { applyEditedTodoKeyPressedEffects } from './commands/editedTodoKeyPressed.js';
import type { EditedTodoKeyPressedBag, EditedTodoKeyPressedOutcome } from './todoClientTypes.js';
import { applyUpdateTodoEffects } from './commands/updateTodo.js';
import type { UpdateTodoBag, UpdateTodoOutcome } from './todoClientTypes.js';
import { applyDeleteTodoEffects } from './commands/deleteTodo.js';
import type { DeleteTodoBag, DeleteTodoOutcome } from './todoClientTypes.js';
import { applyClearDoneEffects } from './commands/clearDone.js';
import type { ClearDoneBag, ClearDoneOutcome } from './todoClientTypes.js';

export async function replayAfterResolve(records: JournalRecord[], effects: TodoClientEffects): Promise<void> {
    const MODULE = 'todoClient';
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
        if (migrated.command === 'loadTodos') {
            await applyLoadTodosEffects(
                outcome as LoadTodosOutcome,
                migrated.bag as LoadTodosBag,
                effects
            );
            continue;
        }
        if (migrated.command === 'ensureCategory') {
            await applyEnsureCategoryEffects(
                outcome as EnsureCategoryOutcome,
                migrated.bag as EnsureCategoryBag,
                effects
            );
            continue;
        }
        if (migrated.command === 'loadTodosReady') {
            await applyLoadTodosReadyEffects(
                outcome as LoadTodosReadyOutcome,
                migrated.bag as LoadTodosReadyBag,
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
        if (migrated.command === 'newTodoChanged') {
            await applyNewTodoChangedEffects(
                outcome as NewTodoChangedOutcome,
                migrated.bag as NewTodoChangedBag,
                effects
            );
            continue;
        }
        if (migrated.command === 'newTodoKeyPressed') {
            await applyNewTodoKeyPressedEffects(
                outcome as NewTodoKeyPressedOutcome,
                migrated.bag as NewTodoKeyPressedBag,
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
        if (migrated.command === 'editTodo') {
            await applyEditTodoEffects(
                outcome as EditTodoOutcome,
                migrated.bag as EditTodoBag,
                effects
            );
            continue;
        }
        if (migrated.command === 'editedTodoChanged') {
            await applyEditedTodoChangedEffects(
                outcome as EditedTodoChangedOutcome,
                migrated.bag as EditedTodoChangedBag,
                effects
            );
            continue;
        }
        if (migrated.command === 'editedTodoKeyPressed') {
            await applyEditedTodoKeyPressedEffects(
                outcome as EditedTodoKeyPressedOutcome,
                migrated.bag as EditedTodoKeyPressedBag,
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
