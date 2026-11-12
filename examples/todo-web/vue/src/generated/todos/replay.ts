import type { JournalRecord } from '../journal/journal.js';
import type { TodosEffects } from './todosEffects.js';
import { migrateBag } from '../../todos/migrate.js';
import { applyReloadTodosEffects } from './commands/reloadTodos.js';
import type { ReloadTodosBag, ReloadTodosOutcome } from './todosTypes.js';
import { applyLoadUserNamesEffects } from './commands/loadUserNames.js';
import type { LoadUserNamesBag, LoadUserNamesOutcome } from './todosTypes.js';
import { applyNewTodoChangedEffects } from './commands/newTodoChanged.js';
import type { NewTodoChangedBag, NewTodoChangedOutcome } from './todosTypes.js';
import { applyNewTodoDueDateChangedEffects } from './commands/newTodoDueDateChanged.js';
import type { NewTodoDueDateChangedBag, NewTodoDueDateChangedOutcome } from './todosTypes.js';
import { applyNewTodoAssigneeChangedEffects } from './commands/newTodoAssigneeChanged.js';
import type { NewTodoAssigneeChangedBag, NewTodoAssigneeChangedOutcome } from './todosTypes.js';
import { applyNewTodoKeyPressedEffects } from './commands/newTodoKeyPressed.js';
import type { NewTodoKeyPressedBag, NewTodoKeyPressedOutcome } from './todosTypes.js';
import { applyCreateTodoEffects } from './commands/createTodo.js';
import type { CreateTodoBag, CreateTodoOutcome } from './todosTypes.js';
import { applySubmitCreateTodoEffects } from './commands/submitCreateTodo.js';
import type { SubmitCreateTodoBag, SubmitCreateTodoOutcome } from './todosTypes.js';
import { applyToggleTodoEffects } from './commands/toggleTodo.js';
import type { ToggleTodoBag, ToggleTodoOutcome } from './todosTypes.js';
import { applyToggleAllEffects } from './commands/toggleAll.js';
import type { ToggleAllBag, ToggleAllOutcome } from './todosTypes.js';
import { applyEditTodoEffects } from './commands/editTodo.js';
import type { EditTodoBag, EditTodoOutcome } from './todosTypes.js';
import { applyEditedTodoChangedEffects } from './commands/editedTodoChanged.js';
import type { EditedTodoChangedBag, EditedTodoChangedOutcome } from './todosTypes.js';
import { applyEditedTodoDueDateChangedEffects } from './commands/editedTodoDueDateChanged.js';
import type { EditedTodoDueDateChangedBag, EditedTodoDueDateChangedOutcome } from './todosTypes.js';
import { applyEditedTodoKeyPressedEffects } from './commands/editedTodoKeyPressed.js';
import type { EditedTodoKeyPressedBag, EditedTodoKeyPressedOutcome } from './todosTypes.js';
import { applyUpdateTodoEffects } from './commands/updateTodo.js';
import type { UpdateTodoBag, UpdateTodoOutcome } from './todosTypes.js';
import { applySubmitUpdateTodoEffects } from './commands/submitUpdateTodo.js';
import type { SubmitUpdateTodoBag, SubmitUpdateTodoOutcome } from './todosTypes.js';
import { applyDeleteTodoEffects } from './commands/deleteTodo.js';
import type { DeleteTodoBag, DeleteTodoOutcome } from './todosTypes.js';
import { applyClearDoneEffects } from './commands/clearDone.js';
import type { ClearDoneBag, ClearDoneOutcome } from './todosTypes.js';

export async function replayAfterResolve(records: JournalRecord[], effects: TodosEffects): Promise<void> {
    const MODULE = 'todos';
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

        if (migrated.command === 'reloadTodos') {
            await applyReloadTodosEffects(
                outcome as ReloadTodosOutcome,
                migrated.bag as ReloadTodosBag,
                effects
            );
            continue;
        }
        if (migrated.command === 'loadUserNames') {
            await applyLoadUserNamesEffects(
                outcome as LoadUserNamesOutcome,
                migrated.bag as LoadUserNamesBag,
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
        if (migrated.command === 'newTodoDueDateChanged') {
            await applyNewTodoDueDateChangedEffects(
                outcome as NewTodoDueDateChangedOutcome,
                migrated.bag as NewTodoDueDateChangedBag,
                effects
            );
            continue;
        }
        if (migrated.command === 'newTodoAssigneeChanged') {
            await applyNewTodoAssigneeChangedEffects(
                outcome as NewTodoAssigneeChangedOutcome,
                migrated.bag as NewTodoAssigneeChangedBag,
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
        if (migrated.command === 'submitCreateTodo') {
            await applySubmitCreateTodoEffects(
                outcome as SubmitCreateTodoOutcome,
                migrated.bag as SubmitCreateTodoBag,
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
        if (migrated.command === 'editedTodoDueDateChanged') {
            await applyEditedTodoDueDateChangedEffects(
                outcome as EditedTodoDueDateChangedOutcome,
                migrated.bag as EditedTodoDueDateChangedBag,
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
        if (migrated.command === 'submitUpdateTodo') {
            await applySubmitUpdateTodoEffects(
                outcome as SubmitUpdateTodoOutcome,
                migrated.bag as SubmitUpdateTodoBag,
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
