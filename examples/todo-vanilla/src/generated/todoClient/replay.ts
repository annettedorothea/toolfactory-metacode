import type { JournalRecord } from '../journal/journal.js';
import type { TodoClientEffects } from './todoClientEffects.js';
import { migrateBag } from '../../todoClient/migrate.js';
import { applyInitEffects } from './commands/init.js';
import type { InitBag, InitOutcome } from './todoClientTypes.js';
import { applyLoadAppEffects } from './commands/loadApp.js';
import type { LoadAppBag, LoadAppOutcome } from './todoClientTypes.js';
import { applyChangeFilterEffects } from './commands/changeFilter.js';
import type { ChangeFilterBag, ChangeFilterOutcome } from './todoClientTypes.js';
import { applySelectCategoryEffects } from './commands/selectCategory.js';
import type { SelectCategoryBag, SelectCategoryOutcome } from './todoClientTypes.js';
import { applyNewTodoChangedEffects } from './commands/newTodoChanged.js';
import type { NewTodoChangedBag, NewTodoChangedOutcome } from './todoClientTypes.js';
import { applyNewTodoDueDateChangedEffects } from './commands/newTodoDueDateChanged.js';
import type { NewTodoDueDateChangedBag, NewTodoDueDateChangedOutcome } from './todoClientTypes.js';
import { applyNewTodoKeyPressedEffects } from './commands/newTodoKeyPressed.js';
import type { NewTodoKeyPressedBag, NewTodoKeyPressedOutcome } from './todoClientTypes.js';
import { applyCreateTodoEffects } from './commands/createTodo.js';
import type { CreateTodoBag, CreateTodoOutcome } from './todoClientTypes.js';
import { applySubmitCreateTodoEffects } from './commands/submitCreateTodo.js';
import type { SubmitCreateTodoBag, SubmitCreateTodoOutcome } from './todoClientTypes.js';
import { applyReloadTodosEffects } from './commands/reloadTodos.js';
import type { ReloadTodosBag, ReloadTodosOutcome } from './todoClientTypes.js';
import { applyToggleTodoEffects } from './commands/toggleTodo.js';
import type { ToggleTodoBag, ToggleTodoOutcome } from './todoClientTypes.js';
import { applyToggleAllEffects } from './commands/toggleAll.js';
import type { ToggleAllBag, ToggleAllOutcome } from './todoClientTypes.js';
import { applyEditTodoEffects } from './commands/editTodo.js';
import type { EditTodoBag, EditTodoOutcome } from './todoClientTypes.js';
import { applyEditedTodoChangedEffects } from './commands/editedTodoChanged.js';
import type { EditedTodoChangedBag, EditedTodoChangedOutcome } from './todoClientTypes.js';
import { applyEditedTodoDueDateChangedEffects } from './commands/editedTodoDueDateChanged.js';
import type { EditedTodoDueDateChangedBag, EditedTodoDueDateChangedOutcome } from './todoClientTypes.js';
import { applyEditedTodoKeyPressedEffects } from './commands/editedTodoKeyPressed.js';
import type { EditedTodoKeyPressedBag, EditedTodoKeyPressedOutcome } from './todoClientTypes.js';
import { applyUpdateTodoEffects } from './commands/updateTodo.js';
import type { UpdateTodoBag, UpdateTodoOutcome } from './todoClientTypes.js';
import { applySubmitUpdateTodoEffects } from './commands/submitUpdateTodo.js';
import type { SubmitUpdateTodoBag, SubmitUpdateTodoOutcome } from './todoClientTypes.js';
import { applyDeleteTodoEffects } from './commands/deleteTodo.js';
import type { DeleteTodoBag, DeleteTodoOutcome } from './todoClientTypes.js';
import { applyClearDoneEffects } from './commands/clearDone.js';
import type { ClearDoneBag, ClearDoneOutcome } from './todoClientTypes.js';
import { applyNewCategoryChangedEffects } from './commands/newCategoryChanged.js';
import type { NewCategoryChangedBag, NewCategoryChangedOutcome } from './todoClientTypes.js';
import { applyNewCategoryKeyPressedEffects } from './commands/newCategoryKeyPressed.js';
import type { NewCategoryKeyPressedBag, NewCategoryKeyPressedOutcome } from './todoClientTypes.js';
import { applyCreateCategoryEffects } from './commands/createCategory.js';
import type { CreateCategoryBag, CreateCategoryOutcome } from './todoClientTypes.js';
import { applySubmitCreateCategoryEffects } from './commands/submitCreateCategory.js';
import type { SubmitCreateCategoryBag, SubmitCreateCategoryOutcome } from './todoClientTypes.js';
import { applyEditCategoryEffects } from './commands/editCategory.js';
import type { EditCategoryBag, EditCategoryOutcome } from './todoClientTypes.js';
import { applyEditedCategoryChangedEffects } from './commands/editedCategoryChanged.js';
import type { EditedCategoryChangedBag, EditedCategoryChangedOutcome } from './todoClientTypes.js';
import { applyEditedCategoryKeyPressedEffects } from './commands/editedCategoryKeyPressed.js';
import type { EditedCategoryKeyPressedBag, EditedCategoryKeyPressedOutcome } from './todoClientTypes.js';
import { applyRenameCategoryEffects } from './commands/renameCategory.js';
import type { RenameCategoryBag, RenameCategoryOutcome } from './todoClientTypes.js';
import { applySubmitRenameCategoryEffects } from './commands/submitRenameCategory.js';
import type { SubmitRenameCategoryBag, SubmitRenameCategoryOutcome } from './todoClientTypes.js';
import { applyRemoveCategoryEffects } from './commands/removeCategory.js';
import type { RemoveCategoryBag, RemoveCategoryOutcome } from './todoClientTypes.js';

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
        if (migrated.command === 'reloadTodos') {
            await applyReloadTodosEffects(
                outcome as ReloadTodosOutcome,
                migrated.bag as ReloadTodosBag,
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
        if (migrated.command === 'newCategoryChanged') {
            await applyNewCategoryChangedEffects(
                outcome as NewCategoryChangedOutcome,
                migrated.bag as NewCategoryChangedBag,
                effects
            );
            continue;
        }
        if (migrated.command === 'newCategoryKeyPressed') {
            await applyNewCategoryKeyPressedEffects(
                outcome as NewCategoryKeyPressedOutcome,
                migrated.bag as NewCategoryKeyPressedBag,
                effects
            );
            continue;
        }
        if (migrated.command === 'createCategory') {
            await applyCreateCategoryEffects(
                outcome as CreateCategoryOutcome,
                migrated.bag as CreateCategoryBag,
                effects
            );
            continue;
        }
        if (migrated.command === 'submitCreateCategory') {
            await applySubmitCreateCategoryEffects(
                outcome as SubmitCreateCategoryOutcome,
                migrated.bag as SubmitCreateCategoryBag,
                effects
            );
            continue;
        }
        if (migrated.command === 'editCategory') {
            await applyEditCategoryEffects(
                outcome as EditCategoryOutcome,
                migrated.bag as EditCategoryBag,
                effects
            );
            continue;
        }
        if (migrated.command === 'editedCategoryChanged') {
            await applyEditedCategoryChangedEffects(
                outcome as EditedCategoryChangedOutcome,
                migrated.bag as EditedCategoryChangedBag,
                effects
            );
            continue;
        }
        if (migrated.command === 'editedCategoryKeyPressed') {
            await applyEditedCategoryKeyPressedEffects(
                outcome as EditedCategoryKeyPressedOutcome,
                migrated.bag as EditedCategoryKeyPressedBag,
                effects
            );
            continue;
        }
        if (migrated.command === 'renameCategory') {
            await applyRenameCategoryEffects(
                outcome as RenameCategoryOutcome,
                migrated.bag as RenameCategoryBag,
                effects
            );
            continue;
        }
        if (migrated.command === 'submitRenameCategory') {
            await applySubmitRenameCategoryEffects(
                outcome as SubmitRenameCategoryOutcome,
                migrated.bag as SubmitRenameCategoryBag,
                effects
            );
            continue;
        }
        if (migrated.command === 'removeCategory') {
            await applyRemoveCategoryEffects(
                outcome as RemoveCategoryOutcome,
                migrated.bag as RemoveCategoryBag,
                effects
            );
            continue;
        }
        throw new Error(`No replay handler for command '${migrated.command}'`);
    }
}
