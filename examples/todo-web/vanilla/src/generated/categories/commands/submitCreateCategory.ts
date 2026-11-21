import { journalWriter, type Journal } from '../../journal/journal.js';
import { requireBagFields } from '../../utils/requireBagFields.js';
import type { Runtime, SimulationFlag, DevExecuteFlag } from '../../utils/runtime.js';
import type { Spawn } from '../../utils/spawn.js';
import type { Transaction } from '../../utils/transaction.js';
import type { CategoriesModules } from '../categoriesApi.js';
import type { CategoriesLookups } from '../categoriesLookups.js';
import type { CategoriesEffects } from '../categoriesEffects.js';
import type { CategoriesGateways } from '../categoriesGateways.js';
import type { SubmitCreateCategoryBag, SubmitCreateCategoryOutcome } from '../categoriesTypes.js';
import { BAG_VERSION } from '../categoriesTypes.js';

const MODULE = 'categories';
const COMMAND = 'submitCreateCategory';

export type SubmitCreateCategoryDeps = Runtime & SimulationFlag & DevExecuteFlag & {
    lookups: CategoriesLookups
    effects: CategoriesEffects
    gateways: CategoriesGateways
    journal: Journal
    spawn: Spawn
    transaction: Transaction
    modules: CategoriesModules
};

export type SubmitCreateCategoryCallOptions = {
    id?: string
    timestamp?: string
    credential?: string
};

export async function submitCreateCategory(
    name: string,
    filter: string,
    deps: SubmitCreateCategoryDeps,
    options?: SubmitCreateCategoryCallOptions
): Promise<void> {
    const bag: SubmitCreateCategoryBag = {
        id: options?.id ?? deps.uuid(),
        timestamp: options?.timestamp ?? deps.now(),
        bagVersion: BAG_VERSION,
        credential: options?.credential,
        name,
        filter,
    };
    return executeSubmitCreateCategory(bag, deps);
}

export async function executeSubmitCreateCategory(
    bag: SubmitCreateCategoryBag,
    deps: SubmitCreateCategoryDeps
): Promise<void> {
    return deps.transaction.run('categories.submitCreateCategory', () => runSubmitCreateCategory(bag, deps));
}

async function runSubmitCreateCategory(
    bag: SubmitCreateCategoryBag,
    deps: SubmitCreateCategoryDeps
): Promise<void> {
    const journal = journalWriter(deps, { module: MODULE, command: COMMAND }, bag);
    let outcome: SubmitCreateCategoryOutcome;
    try {
        await journal('start');
        await journal('pinned');

        if (deps.simulation) {
            if (bag.created === undefined) {
                throw new Error('simulation: missing gateway stub created');
            }
        } else {
            if (bag.created !== undefined) {
                throw new Error('gateway stub present but simulation is off: created');
            }
            bag.created = await deps.gateways.apiCreateCategory(bag.name!);
        }
        bag.categoryId = bag.created!.categoryId;
        bag.categoryName = bag.created!.name;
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
        bag.categories = bag.categoriesResult!.categories;

        outcome = 'success';
        await journal('resolved', { outcome });
        await applySubmitCreateCategoryEffects(outcome, bag, deps.effects);
        await journal('done', { outcome });
        if (outcome === 'success') {
            await deps.modules.todos.reloadTodos({ categoryId: bag.categoryId!, categoryName: bag.categoryName!, filter: bag.filter! }, { timestamp: bag.timestamp, credential: bag.credential });
        }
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

export async function applySubmitCreateCategoryEffects(outcome: SubmitCreateCategoryOutcome, bag: SubmitCreateCategoryBag, effects: CategoriesEffects): Promise<void> {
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
