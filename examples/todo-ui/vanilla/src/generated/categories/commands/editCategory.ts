import { journalWriter, type Journal } from '../../journal/journal.js';
import { requireBagFields } from '../../utils/requireBagFields.js';
import type { Runtime, DevExecuteFlag } from '../../utils/runtime.js';
import type { Spawn } from '../../utils/spawn.js';
import type { Transaction } from '../../utils/transaction.js';
import type { CategoriesModules } from '../categoriesApi.js';
import type { CategoriesLookups } from '../categoriesLookups.js';
import type { CategoriesEffects } from '../categoriesEffects.js';
import type { CategoriesGateways } from '../categoriesGateways.js';
import type { EditCategoryBag, EditCategoryOutcome } from '../categoriesTypes.js';
import { BAG_VERSION } from '../categoriesTypes.js';

const MODULE = 'categories';
const COMMAND = 'editCategory';

export type EditCategoryDeps = Runtime & DevExecuteFlag & {
    lookups: CategoriesLookups
    effects: CategoriesEffects
    gateways: CategoriesGateways
    journal: Journal
    spawn: Spawn
    transaction: Transaction
    modules: CategoriesModules
};

export type EditCategoryCallOptions = {
    id?: string
    timestamp?: string
    credential?: string
};

export async function editCategory(
    categoryId: string,
    deps: EditCategoryDeps,
    options?: EditCategoryCallOptions
): Promise<void> {
    const bag: EditCategoryBag = {
        id: options?.id ?? deps.uuid(),
        timestamp: options?.timestamp ?? deps.now(),
        bagVersion: BAG_VERSION,
        credential: options?.credential,
        categoryId,
    };
    return executeEditCategory(bag, deps);
}

export async function executeEditCategory(
    bag: EditCategoryBag,
    deps: EditCategoryDeps
): Promise<void> {
    return deps.transaction.run('categories.editCategory', () => runEditCategory(bag, deps));
}

async function runEditCategory(
    bag: EditCategoryBag,
    deps: EditCategoryDeps
): Promise<void> {
    const journal = journalWriter(deps, { module: MODULE, command: COMMAND }, bag);
    let outcome: EditCategoryOutcome;
    try {
        await journal('start');
        await journal('pinned');

        bag.category = await deps.lookups.categoryById(bag.categoryId!);
        bag.name = bag.category!.name;

        outcome = 'success';
        await journal('resolved', { outcome });
        await applyEditCategoryEffects(outcome, bag, deps.effects);
        await journal('done', { outcome });
    } catch (error) {
        try {
            await journal('failed', { error });
        } catch {
        }
        throw error;
    }
    if (outcome === 'success') {
            return;
    }
    const _exhaustive: never = outcome;
    throw new Error(`Unhandled outcome '${_exhaustive}'`);
}

export async function applyEditCategoryEffects(outcome: EditCategoryOutcome, bag: EditCategoryBag, effects: CategoriesEffects): Promise<void> {
    if (outcome === 'success') {
        requireBagFields(bag, ['categoryId', 'name'] as const);
        await effects.beginCategoryEdit({
            categoryId: bag.categoryId,
            name: bag.name,
        });
        return;
    }
    const _exhaustive: never = outcome;
    throw new Error(`Unhandled outcome '${_exhaustive}'`);
}
