import { journalWriter, type Journal } from '../../journal/journal.js';
import type { Runtime, SimulationFlag, DevExecuteFlag } from '../../utils/runtime.js';
import type { Spawn } from '../../utils/spawn.js';
import type { Transaction } from '../../utils/transaction.js';
import { createCategoryFunctions } from '../../../categories/createCategoryFunctions.js';
import type { CategoriesModules } from '../categoriesApi.js';
import type { CategoriesLookups } from '../categoriesLookups.js';
import type { CategoriesEffects } from '../categoriesEffects.js';
import type { CategoriesGateways } from '../categoriesGateways.js';
import type { CreateCategoryBag, CreateCategoryOutcome } from '../categoriesTypes.js';
import { BAG_VERSION } from '../categoriesTypes.js';

const MODULE = 'categories';
const COMMAND = 'createCategory';

export type CreateCategoryDeps = Runtime & SimulationFlag & DevExecuteFlag & {
    lookups: CategoriesLookups
    effects: CategoriesEffects
    gateways: CategoriesGateways
    journal: Journal
    spawn: Spawn
    transaction: Transaction
    modules: CategoriesModules
};

export type CreateCategoryCallOptions = {
    id?: string
    timestamp?: string
    credential?: string
};

export async function createCategory(
    name: string,
    filter: string,
    deps: CreateCategoryDeps,
    options?: CreateCategoryCallOptions
): Promise<void> {
    const bag: CreateCategoryBag = {
        id: options?.id ?? deps.uuid(),
        timestamp: options?.timestamp ?? deps.now(),
        bagVersion: BAG_VERSION,
        credential: options?.credential,
        name,
        filter,
    };
    return executeCreateCategory(bag, deps);
}

export async function executeCreateCategory(
    bag: CreateCategoryBag,
    deps: CreateCategoryDeps
): Promise<void> {
    return deps.transaction.run('categories.createCategory', () => runCreateCategory(bag, deps));
}

async function runCreateCategory(
    bag: CreateCategoryBag,
    deps: CreateCategoryDeps
): Promise<void> {
    const journal = journalWriter(deps, { module: MODULE, command: COMMAND }, bag);
    let outcome: CreateCategoryOutcome;
    try {
        await journal('start');
        await journal('pinned');


        outcome = await createCategoryFunctions.resolveOutcome(bag);
        await journal('resolved', { outcome });
        await applyCreateCategoryEffects(outcome, bag, deps.effects);
        await journal('done', { outcome });
        if (outcome === 'success') {
            await deps.modules.categories.submitCreateCategory({ name: bag.name!, filter: bag.filter! }, { timestamp: bag.timestamp, credential: bag.credential });
        }
    } catch (error) {
        try {
            await journal('failed', { error });
        } catch {
        }
        throw error;
    }
    if (outcome === 'empty') {
            return;
    }
    if (outcome === 'success') {
            return;
    }
    const _exhaustive: never = outcome;
    throw new Error(`Unhandled outcome '${_exhaustive}'`);
}

export async function applyCreateCategoryEffects(outcome: CreateCategoryOutcome, _bag: CreateCategoryBag, effects: CategoriesEffects): Promise<void> {
    if (outcome === 'empty') {
        return;
    }
    if (outcome === 'success') {
        await effects.clearCategoryDraft();
        return;
    }
    const _exhaustive: never = outcome;
    throw new Error(`Unhandled outcome '${_exhaustive}'`);
}
