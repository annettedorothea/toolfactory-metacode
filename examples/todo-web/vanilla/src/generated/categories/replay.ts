import type { JournalRecord } from '../journal/journal.js';
import type { CategoriesEffects } from './categoriesEffects.js';
import { migrateBag } from '../../categories/migrate.js';
import { applyLoadForRouteEffects } from './commands/loadForRoute.js';
import type { LoadForRouteBag, LoadForRouteOutcome } from './categoriesTypes.js';
import { applyNewCategoryChangedEffects } from './commands/newCategoryChanged.js';
import type { NewCategoryChangedBag, NewCategoryChangedOutcome } from './categoriesTypes.js';
import { applyNewCategoryKeyPressedEffects } from './commands/newCategoryKeyPressed.js';
import type { NewCategoryKeyPressedBag, NewCategoryKeyPressedOutcome } from './categoriesTypes.js';
import { applyCreateCategoryEffects } from './commands/createCategory.js';
import type { CreateCategoryBag, CreateCategoryOutcome } from './categoriesTypes.js';
import { applySubmitCreateCategoryEffects } from './commands/submitCreateCategory.js';
import type { SubmitCreateCategoryBag, SubmitCreateCategoryOutcome } from './categoriesTypes.js';
import { applyEditCategoryEffects } from './commands/editCategory.js';
import type { EditCategoryBag, EditCategoryOutcome } from './categoriesTypes.js';
import { applyEditedCategoryChangedEffects } from './commands/editedCategoryChanged.js';
import type { EditedCategoryChangedBag, EditedCategoryChangedOutcome } from './categoriesTypes.js';
import { applyEditedCategoryKeyPressedEffects } from './commands/editedCategoryKeyPressed.js';
import type { EditedCategoryKeyPressedBag, EditedCategoryKeyPressedOutcome } from './categoriesTypes.js';
import { applyRenameCategoryEffects } from './commands/renameCategory.js';
import type { RenameCategoryBag, RenameCategoryOutcome } from './categoriesTypes.js';
import { applySubmitRenameCategoryEffects } from './commands/submitRenameCategory.js';
import type { SubmitRenameCategoryBag, SubmitRenameCategoryOutcome } from './categoriesTypes.js';
import { applyRemoveCategoryEffects } from './commands/removeCategory.js';
import type { RemoveCategoryBag, RemoveCategoryOutcome } from './categoriesTypes.js';

export async function replayAfterResolve(records: JournalRecord[], effects: CategoriesEffects): Promise<void> {
    const MODULE = 'categories';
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

        if (migrated.command === 'loadForRoute') {
            await applyLoadForRouteEffects(
                outcome as LoadForRouteOutcome,
                migrated.bag as LoadForRouteBag,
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
