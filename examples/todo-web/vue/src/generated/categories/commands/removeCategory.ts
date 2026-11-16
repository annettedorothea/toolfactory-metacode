import { journalWriter, type Journal, type JournalStage } from '../../journal/journal.js';
import { requireBagFields } from '../../utils/requireBagFields.js';
import type { Runtime, SimulationFlag, DevExecuteFlag } from '../../utils/runtime.js';
import type { Spawn } from '../../utils/spawn.js';
import type { Transaction } from '../../utils/transaction.js';
import { removeCategoryFunctions } from '../../../categories/removeCategoryFunctions.js';
import type { CategoriesModules } from '../categoriesApi.js';
import type { CategoriesLookups } from '../categoriesLookups.js';
import type { CategoriesEffects } from '../categoriesEffects.js';
import type { CategoriesGateways } from '../categoriesGateways.js';
import type { RemoveCategoryBag, RemoveCategoryOutcome } from '../categoriesTypes.js';
import { BAG_VERSION } from '../categoriesTypes.js';

const MODULE = 'categories';
const COMMAND = 'removeCategory';

export type RemoveCategoryDeps = Runtime & SimulationFlag & DevExecuteFlag & {
    lookups: CategoriesLookups
    effects: CategoriesEffects
    gateways: CategoriesGateways
    journal: Journal
    spawn: Spawn
    transaction: Transaction
    modules: CategoriesModules
};

export type RemoveCategoryCallOptions = {
    id?: string
    timestamp?: string
    credential?: string
};

export async function removeCategory(
    targetCategoryId: string,
    activeCategoryId: string,
    filter: string,
    deps: RemoveCategoryDeps,
    options?: RemoveCategoryCallOptions
): Promise<void> {
    const bag: RemoveCategoryBag = {
        id: options?.id ?? deps.uuid(),
        timestamp: options?.timestamp ?? deps.now(),
        bagVersion: BAG_VERSION,
        credential: options?.credential,
        targetCategoryId,
        activeCategoryId,
        filter,
    };
    return executeRemoveCategory(bag, deps);
}

export async function executeRemoveCategory(
    bag: RemoveCategoryBag,
    deps: RemoveCategoryDeps
): Promise<void> {
    return deps.transaction.run('categories.removeCategory', () => runRemoveCategory(bag, deps));
}

async function runRemoveCategory(
    bag: RemoveCategoryBag,
    deps: RemoveCategoryDeps
): Promise<void> {
    const journal = journalWriter(deps, { module: MODULE, command: COMMAND }, bag);
    let stage: JournalStage = 'beforePins';
    let outcome: RemoveCategoryOutcome;
    try {
        await journal(stage);

        stage = 'beforeResolve';
        await journal(stage);

        if (deps.simulation) {
            if (bag.deleted === undefined) {
                throw new Error('simulation: missing gateway stub deleted');
            }
        } else {
            if (bag.deleted !== undefined) {
                throw new Error('gateway stub present but simulation is off: deleted');
            }
            bag.deleted = await deps.gateways.apiDeleteCategory(bag.targetCategoryId!);
        }
        if (deps.simulation) {
            if (bag.categoriesResult === undefined) {
                throw new Error('simulation: missing gateway stub categoriesResult');
            }
        } else {
            if (bag.categoriesResult !== undefined) {
                throw new Error('gateway stub present but simulation is off: categoriesResult');
            }
            bag.categoriesResult = await deps.gateways.fetchCategories();
        }
        await removeCategoryFunctions.setCategories(bag, deps.lookups);
        await removeCategoryFunctions.setCategoryId(bag, deps.lookups);
        await removeCategoryFunctions.setCategoryName(bag, deps.lookups);

        stage = 'afterResolve';
        outcome = await removeCategoryFunctions.resolveOutcome(bag, deps.lookups);
        await journal(stage, { outcome });
        await applyRemoveCategoryEffects(outcome, bag, deps.effects);
        stage = 'beforeReturn';
        await journal(stage, { outcome });
        if (outcome === 'success') {
            await deps.modules.todos.reloadTodos({ categoryId: bag.categoryId!, categoryName: bag.categoryName!, filter: bag.filter! });
        }
    } catch (error) {
        try {
            await journal(stage, { error });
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

export async function applyRemoveCategoryEffects(outcome: RemoveCategoryOutcome, bag: RemoveCategoryBag, effects: CategoriesEffects): Promise<void> {
    if (outcome === 'success') {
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
