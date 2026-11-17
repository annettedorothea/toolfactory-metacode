import { journalWriter, type Journal } from '../../journal/journal.js';
import { requireBagFields } from '../../utils/requireBagFields.js';
import type { Runtime, SimulationFlag, DevExecuteFlag } from '../../utils/runtime.js';
import type { Spawn } from '../../utils/spawn.js';
import type { Transaction } from '../../utils/transaction.js';
import { deleteCategoryFunctions } from '../../../todo/deleteCategoryFunctions.js';
import type { TodoModules } from '../todoApi.js';
import type { TodoLookups } from '../todoLookups.js';
import type { TodoEffects } from '../todoEffects.js';
import type { TodoGateways } from '../todoGateways.js';
import type { DeleteCategoryBag, DeleteCategoryOutcome } from '../todoTypes.js';
import { BAG_VERSION } from '../todoTypes.js';

const MODULE = 'todo';
const COMMAND = 'deleteCategory';

export type DeleteCategoryDeps = Runtime & SimulationFlag & DevExecuteFlag & {
    lookups: TodoLookups
    effects: TodoEffects
    gateways: TodoGateways
    journal: Journal
    spawn: Spawn
    transaction: Transaction
    modules: TodoModules
};

export type DeleteCategoryCallOptions = {
    id?: string
    timestamp?: string
    credential?: string
};

export async function deleteCategory(
    categoryId: string,
    deps: DeleteCategoryDeps,
    options?: DeleteCategoryCallOptions
): Promise<void> {
    const bag: DeleteCategoryBag = {
        id: options?.id ?? deps.uuid(),
        timestamp: options?.timestamp ?? deps.now(),
        bagVersion: BAG_VERSION,
        credential: options?.credential,
        categoryId,
    };
    return executeDeleteCategory(bag, deps);
}

export async function executeDeleteCategory(
    bag: DeleteCategoryBag,
    deps: DeleteCategoryDeps
): Promise<void> {
    return deps.transaction.run('todo.deleteCategory', () => runDeleteCategory(bag, deps));
}

async function runDeleteCategory(
    bag: DeleteCategoryBag,
    deps: DeleteCategoryDeps
): Promise<void> {
    const journal = journalWriter(deps, { module: MODULE, command: COMMAND }, bag);
    let outcome: DeleteCategoryOutcome;
    try {
        await journal('start');
        await journal('pinned');

        bag.categoryExists = await deps.lookups.hasCategory(bag.categoryId!);
        await deleteCategoryFunctions.ensureCanDelete(bag);

        outcome = 'success';
        await journal('resolved', { outcome });
        await applyDeleteCategoryEffects(outcome, bag, deps.effects);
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

export async function applyDeleteCategoryEffects(outcome: DeleteCategoryOutcome, bag: DeleteCategoryBag, effects: TodoEffects): Promise<void> {
    if (outcome === 'success') {
        requireBagFields(bag, ['categoryId'] as const);
        await effects.deleteCategory({
            categoryId: bag.categoryId,
        });
        return;
    }
    const _exhaustive: never = outcome;
    throw new Error(`Unhandled outcome '${_exhaustive}'`);
}
