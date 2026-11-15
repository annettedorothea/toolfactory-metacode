import { journalWriter, type Journal, type JournalStage } from '../../journal/journal.js';
import { requireBagFields } from '../../utils/requireBagFields.js';
import type { Runtime, SimulationFlag, DevExecuteFlag } from '../../utils/runtime.js';
import type { Spawn } from '../../utils/spawn.js';
import type { Transaction } from '../../utils/transaction.js';
import { createCategoryFunctions } from '../../../todo/createCategoryFunctions.js';
import type { TodoModules } from '../todoApi.js';
import type { TodoLookups } from '../todoLookups.js';
import type { TodoEffects } from '../todoEffects.js';
import type { TodoGateways } from '../todoGateways.js';
import type { CreateCategoryBag, CreateCategoryOutcome, Category } from '../todoTypes.js';
import { BAG_VERSION } from '../todoTypes.js';

const MODULE = 'todo';
const COMMAND = 'createCategory';

export type CreateCategoryDeps = Runtime & SimulationFlag & DevExecuteFlag & {
    lookups: TodoLookups
    effects: TodoEffects
    gateways: TodoGateways
    journal: Journal
    spawn: Spawn
    transaction: Transaction
    modules: TodoModules
};

export type CreateCategoryCallOptions = {
    id?: string
    timestamp?: string
    credential?: string
};

export async function createCategory(
    name: string,
    deps: CreateCategoryDeps,
    options?: CreateCategoryCallOptions
): Promise<{ category: Category }> {
    const bag: CreateCategoryBag = {
        id: options?.id ?? deps.uuid(),
        timestamp: options?.timestamp ?? deps.now(),
        bagVersion: BAG_VERSION,
        credential: options?.credential,
        name,
    };
    return executeCreateCategory(bag, deps);
}

export async function executeCreateCategory(
    bag: CreateCategoryBag,
    deps: CreateCategoryDeps
): Promise<{ category: Category }> {
    return deps.transaction.run('todo.createCategory', () => runCreateCategory(bag, deps));
}

async function runCreateCategory(
    bag: CreateCategoryBag,
    deps: CreateCategoryDeps
): Promise<{ category: Category }> {
    const journal = journalWriter(deps, { module: MODULE, command: COMMAND }, bag);
    let stage: JournalStage = 'beforePins';
    let outcome: CreateCategoryOutcome;
    try {
        await journal(stage);

        stage = 'beforeResolve';
        await journal(stage);


        stage = 'afterResolve';
        outcome = await createCategoryFunctions.resolveOutcome(bag, deps.lookups);
        await journal(stage, { outcome });
        await applyCreateCategoryEffects(outcome, bag, deps.effects);
        stage = 'beforeReturn';
        await journal(stage, { outcome });
    } catch (error) {
        try {
            await journal(stage, { error });
        } catch {
        }
        throw error;
    }
    if (outcome === 'success') {
            return { category: bag.category! };
    }
    const _exhaustive: never = outcome;
    throw new Error(`Unhandled outcome '${_exhaustive}'`);
}

export async function applyCreateCategoryEffects(outcome: CreateCategoryOutcome, bag: CreateCategoryBag, effects: TodoEffects): Promise<void> {
    if (outcome === 'success') {
        requireBagFields(bag, ['id', 'name'] as const);
        bag.category = await effects.addCategory({
            id: bag.id,
            name: bag.name,
        });
        return;
    }
    const _exhaustive: never = outcome;
    throw new Error(`Unhandled outcome '${_exhaustive}'`);
}
