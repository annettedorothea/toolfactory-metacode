import { journalWriter, type Journal } from '../../journal/journal.js';
import { requireBagFields } from '../../utils/requireBagFields.js';
import type { Runtime, DevExecuteFlag } from '../../utils/runtime.js';
import type { Spawn } from '../../utils/spawn.js';
import type { Transaction } from '../../utils/transaction.js';
import { submitRenameCategoryFunctions } from '../../../categories/submitRenameCategoryFunctions.js';
import type { CategoriesModules } from '../categoriesApi.js';
import type { CategoriesLookups } from '../categoriesLookups.js';
import type { CategoriesEffects } from '../categoriesEffects.js';
import type { CategoriesGateways } from '../categoriesGateways.js';
import type { SubmitRenameCategoryBag, SubmitRenameCategoryOutcome, CatchError } from '../categoriesTypes.js';
import { BAG_VERSION } from '../categoriesTypes.js';

const MODULE = 'categories';
const COMMAND = 'submitRenameCategory';

export type SubmitRenameCategoryDeps = Runtime & DevExecuteFlag & {
    lookups: CategoriesLookups
    effects: CategoriesEffects
    gateways: CategoriesGateways
    journal: Journal
    spawn: Spawn
    transaction: Transaction
    modules: CategoriesModules
};

export type SubmitRenameCategoryCallOptions = {
    id?: string
    timestamp?: string
    credential?: string
};

export async function submitRenameCategory(
    deps: SubmitRenameCategoryDeps,
    options?: SubmitRenameCategoryCallOptions
): Promise<void> {
    const bag: SubmitRenameCategoryBag = {
        id: options?.id ?? deps.uuid(),
        timestamp: options?.timestamp ?? deps.now(),
        bagVersion: BAG_VERSION,
        credential: options?.credential,
    };
    return executeSubmitRenameCategory(bag, deps);
}

export async function executeSubmitRenameCategory(
    bag: SubmitRenameCategoryBag,
    deps: SubmitRenameCategoryDeps
): Promise<void> {
    return deps.transaction.run('categories.submitRenameCategory', () => runSubmitRenameCategory(bag, deps));
}

async function runSubmitRenameCategory(
    bag: SubmitRenameCategoryBag,
    deps: SubmitRenameCategoryDeps
): Promise<void> {
    const journal = journalWriter(deps, { module: MODULE, command: COMMAND }, bag);
    let outcome: SubmitRenameCategoryOutcome;
    try {
        await journal('start');
        await journal('pinned');

        bag.targetCategoryId = await deps.lookups.editingCategoryId();
        bag.name = await deps.lookups.editedCategoryName();
        bag.activeCategoryId = await deps.lookups.categoryId();
        bag.filter = await deps.lookups.filter();
        bag.categoryId = bag.targetCategoryId;
        if (bag.updateResult !== undefined) {
            if (!deps.devExecute) {
                throw new Error('gateway stub only allowed on /dev/execute: updateResult');
            }
        } else {
            bag.updateResult = await deps.gateways.apiUpdateCategory(bag.categoryId!, bag.name!);
        }
        if (bag.categoriesResult !== undefined) {
            if (!deps.devExecute) {
                throw new Error('gateway stub only allowed on /dev/execute: categoriesResult');
            }
        } else {
            bag.categoriesResult = await deps.gateways.fetchCategories();
        }
        bag.categories = bag.categoriesResult!.categories;
        await submitRenameCategoryFunctions.computeCategoryName(bag);

        outcome = await submitRenameCategoryFunctions.resolveOutcome(bag);
        await journal('resolved', { outcome });
        await applySubmitRenameCategoryEffects(outcome, bag, deps.effects);
        await journal('done', { outcome });
        if (outcome === 'success') {
            await deps.modules.todos.reloadTodos({}, { timestamp: bag.timestamp, credential: bag.credential });
            await deps.modules.commons.clearError({}, { timestamp: bag.timestamp, credential: bag.credential });
        }
    } catch (error) {
        try {
            await journal('failed', { error });
        } catch {
        }
        const caught: CatchError = {
            message: error instanceof Error ? error.message : String(error)
        };
        if (typeof error === 'object' && error !== null) {
            const caughtError = error as { status?: unknown; kind?: unknown; code?: unknown };
            if (typeof caughtError.status === 'number') {
                caught.status = caughtError.status;
            }
            if (typeof caughtError.kind === 'string') {
                caught.kind = caughtError.kind;
            }
            if (typeof caughtError.code === 'string' || typeof caughtError.code === 'number') {
                caught.code = String(caughtError.code);
            }
        }
        bag.error = caught;
        await deps.modules.commons.showError({ error: bag.error! }, { timestamp: bag.timestamp, credential: bag.credential });
        throw error;
    }
    if (outcome === 'conflict') {
            return;
    }
    if (outcome === 'success') {
            return;
    }
    const _exhaustive: never = outcome;
    throw new Error(`Unhandled outcome '${_exhaustive}'`);
}

export async function applySubmitRenameCategoryEffects(outcome: SubmitRenameCategoryOutcome, bag: SubmitRenameCategoryBag, effects: CategoriesEffects): Promise<void> {
    if (outcome === 'conflict') {
        return;
    }
    if (outcome === 'success') {
        await effects.endCategoryEdit();
        requireBagFields(bag, ['categories'] as const);
        await effects.setCategories({
            categories: bag.categories,
        });
        requireBagFields(bag, ['categoryId', 'categoryName', 'filter'] as const);
        await effects.setRoute({
            categoryId: bag.categoryId,
            categoryName: bag.categoryName,
            filter: bag.filter,
        });
        return;
    }
    const _exhaustive: never = outcome;
    throw new Error(`Unhandled outcome '${_exhaustive}'`);
}
