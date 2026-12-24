import { journalWriter, type Journal } from '../../journal/journal.js';
import { requireBagFields } from '../../utils/requireBagFields.js';
import type { Runtime, DevExecuteFlag } from '../../utils/runtime.js';
import type { Spawn } from '../../utils/spawn.js';
import type { Transaction } from '../../utils/transaction.js';
import { toggleAllFunctions } from '../../../todo/toggleAllFunctions.js';
import type { TodoModules } from '../todoApi.js';
import type { TodoLookups } from '../todoLookups.js';
import type { TodoEffects } from '../todoEffects.js';
import type { TodoGateways } from '../todoGateways.js';
import type { ToggleAllBag, ToggleAllOutcome } from '../todoTypes.js';
import { BAG_VERSION } from '../todoTypes.js';

const MODULE = 'todo';
const COMMAND = 'toggleAll';

export type ToggleAllDeps = Runtime & DevExecuteFlag & {
    lookups: TodoLookups
    effects: TodoEffects
    gateways: TodoGateways
    journal: Journal
    spawn: Spawn
    transaction: Transaction
    modules: TodoModules
};

export type ToggleAllCallOptions = {
    id?: string
    timestamp?: string
    credential?: string
};

export async function toggleAll(
    categoryId: string,
    deps: ToggleAllDeps,
    options?: ToggleAllCallOptions
): Promise<void> {
    const bag: ToggleAllBag = {
        id: options?.id ?? deps.uuid(),
        timestamp: options?.timestamp ?? deps.now(),
        bagVersion: BAG_VERSION,
        credential: options?.credential,
        categoryId,
    };
    return executeToggleAll(bag, deps);
}

export async function executeToggleAll(
    bag: ToggleAllBag,
    deps: ToggleAllDeps
): Promise<void> {
    return deps.transaction.run('todo.toggleAll', () => runToggleAll(bag, deps));
}

async function runToggleAll(
    bag: ToggleAllBag,
    deps: ToggleAllDeps
): Promise<void> {
    const journal = journalWriter(deps, { module: MODULE, command: COMMAND }, bag);
    let outcome: ToggleAllOutcome;
    try {
        await journal('start');
        await journal('pinned');

        bag.categoryExists = await deps.lookups.hasCategory(bag.categoryId!);
        await toggleAllFunctions.ensureCategoryPresent(bag);
        await toggleAllFunctions.ensureCanToggle(bag);
        bag.todos = await deps.lookups.todosByCategory(bag.categoryId!);
        await toggleAllFunctions.computeAssignee(bag);
        bag.updatedDateTime = bag.timestamp;

        outcome = await toggleAllFunctions.resolveOutcome(bag);
        await journal('resolved', { outcome });
        await applyToggleAllEffects(outcome, bag, deps.effects);
        await journal('done', { outcome });
    } catch (error) {
        try {
            await journal('failed', { error });
        } catch {
        }
        throw error;
    }
    if (outcome === 'completeOpen') {
            return;
    }
    if (outcome === 'reopenAll') {
            return;
    }
    const _exhaustive: never = outcome;
    throw new Error(`Unhandled outcome '${_exhaustive}'`);
}

export async function applyToggleAllEffects(outcome: ToggleAllOutcome, bag: ToggleAllBag, effects: TodoEffects): Promise<void> {
    if (outcome === 'completeOpen') {
        requireBagFields(bag, ['categoryId', 'updatedDateTime', 'assignee'] as const);
        await effects.completeOpenInCategory({
            categoryId: bag.categoryId,
            updatedDateTime: bag.updatedDateTime,
            assignee: bag.assignee,
        });
        return;
    }
    if (outcome === 'reopenAll') {
        requireBagFields(bag, ['categoryId', 'updatedDateTime', 'assignee'] as const);
        await effects.reopenAllInCategory({
            categoryId: bag.categoryId,
            updatedDateTime: bag.updatedDateTime,
            assignee: bag.assignee,
        });
        return;
    }
    const _exhaustive: never = outcome;
    throw new Error(`Unhandled outcome '${_exhaustive}'`);
}
