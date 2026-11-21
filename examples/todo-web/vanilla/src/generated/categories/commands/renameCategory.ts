import { journalWriter, type Journal } from '../../journal/journal.js';
import type { Runtime, SimulationFlag, DevExecuteFlag } from '../../utils/runtime.js';
import type { Spawn } from '../../utils/spawn.js';
import type { Transaction } from '../../utils/transaction.js';
import { renameCategoryFunctions } from '../../../categories/renameCategoryFunctions.js';
import type { CategoriesModules } from '../categoriesApi.js';
import type { CategoriesLookups } from '../categoriesLookups.js';
import type { CategoriesEffects } from '../categoriesEffects.js';
import type { CategoriesGateways } from '../categoriesGateways.js';
import type { RenameCategoryBag, RenameCategoryOutcome } from '../categoriesTypes.js';
import { BAG_VERSION } from '../categoriesTypes.js';

const MODULE = 'categories';
const COMMAND = 'renameCategory';

export type RenameCategoryDeps = Runtime & SimulationFlag & DevExecuteFlag & {
    lookups: CategoriesLookups
    effects: CategoriesEffects
    gateways: CategoriesGateways
    journal: Journal
    spawn: Spawn
    transaction: Transaction
    modules: CategoriesModules
};

export type RenameCategoryCallOptions = {
    id?: string
    timestamp?: string
    credential?: string
};

export async function renameCategory(
    targetCategoryId: string,
    name: string,
    activeCategoryId: string,
    filter: string,
    deps: RenameCategoryDeps,
    options?: RenameCategoryCallOptions
): Promise<void> {
    const bag: RenameCategoryBag = {
        id: options?.id ?? deps.uuid(),
        timestamp: options?.timestamp ?? deps.now(),
        bagVersion: BAG_VERSION,
        credential: options?.credential,
        targetCategoryId,
        name,
        activeCategoryId,
        filter,
    };
    return executeRenameCategory(bag, deps);
}

export async function executeRenameCategory(
    bag: RenameCategoryBag,
    deps: RenameCategoryDeps
): Promise<void> {
    return deps.transaction.run('categories.renameCategory', () => runRenameCategory(bag, deps));
}

async function runRenameCategory(
    bag: RenameCategoryBag,
    deps: RenameCategoryDeps
): Promise<void> {
    const journal = journalWriter(deps, { module: MODULE, command: COMMAND }, bag);
    let outcome: RenameCategoryOutcome;
    try {
        await journal('start');
        await journal('pinned');


        outcome = await renameCategoryFunctions.resolveOutcome(bag);
        await journal('resolved', { outcome });
        await applyRenameCategoryEffects(outcome, bag, deps.effects);
        await journal('done', { outcome });
        if (outcome === 'success') {
            await deps.modules.categories.submitRenameCategory({ targetCategoryId: bag.targetCategoryId!, name: bag.name!, activeCategoryId: bag.activeCategoryId!, filter: bag.filter! }, { timestamp: bag.timestamp, credential: bag.credential });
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

export async function applyRenameCategoryEffects(outcome: RenameCategoryOutcome, _bag: RenameCategoryBag, effects: CategoriesEffects): Promise<void> {
    if (outcome === 'empty') {
        await effects.endCategoryEdit();
        return;
    }
    if (outcome === 'success') {
        return;
    }
    const _exhaustive: never = outcome;
    throw new Error(`Unhandled outcome '${_exhaustive}'`);
}
