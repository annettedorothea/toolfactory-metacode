import { journalWriter, type Journal } from '../../journal/journal.js';
import { requireBagFields } from '../../utils/requireBagFields.js';
import type { Runtime, DevExecuteFlag } from '../../utils/runtime.js';
import type { Spawn } from '../../utils/spawn.js';
import type { Transaction } from '../../utils/transaction.js';
import { clearDoneFunctions } from '../../../todo/clearDoneFunctions.js';
import type { TodoModules } from '../todoApi.js';
import type { TodoLookups } from '../todoLookups.js';
import type { TodoEffects } from '../todoEffects.js';
import type { TodoGateways } from '../todoGateways.js';
import type { ClearDoneBag, ClearDoneOutcome } from '../todoTypes.js';
import { BAG_VERSION } from '../todoTypes.js';

const MODULE = 'todo';
const COMMAND = 'clearDone';

export type ClearDoneDeps = Runtime & DevExecuteFlag & {
    lookups: TodoLookups
    effects: TodoEffects
    gateways: TodoGateways
    journal: Journal
    spawn: Spawn
    transaction: Transaction
    modules: TodoModules
};

export type ClearDoneCallOptions = {
    id?: string
    timestamp?: string
    credential?: string
};

export async function clearDone(
    categoryId: string,
    deps: ClearDoneDeps,
    options?: ClearDoneCallOptions
): Promise<void> {
    const bag: ClearDoneBag = {
        id: options?.id ?? deps.uuid(),
        timestamp: options?.timestamp ?? deps.now(),
        bagVersion: BAG_VERSION,
        credential: options?.credential,
        categoryId,
    };
    return executeClearDone(bag, deps);
}

export async function executeClearDone(
    bag: ClearDoneBag,
    deps: ClearDoneDeps
): Promise<void> {
    return deps.transaction.run('todo.clearDone', () => runClearDone(bag, deps));
}

async function runClearDone(
    bag: ClearDoneBag,
    deps: ClearDoneDeps
): Promise<void> {
    const journal = journalWriter(deps, { module: MODULE, command: COMMAND }, bag);
    let outcome: ClearDoneOutcome;
    try {
        await journal('start');
        await journal('pinned');

        bag.categoryExists = await deps.lookups.hasCategory(bag.categoryId!);
        await clearDoneFunctions.ensureCategoryPresent(bag);
        await clearDoneFunctions.ensureCanClear(bag);
        await clearDoneFunctions.computeAssignee(bag);

        outcome = 'success';
        await journal('resolved', { outcome });
        await applyClearDoneEffects(outcome, bag, deps.effects);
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

export async function applyClearDoneEffects(outcome: ClearDoneOutcome, bag: ClearDoneBag, effects: TodoEffects): Promise<void> {
    if (outcome === 'success') {
        requireBagFields(bag, ['categoryId', 'assignee'] as const);
        await effects.clearDone({
            categoryId: bag.categoryId,
            assignee: bag.assignee,
        });
        return;
    }
    const _exhaustive: never = outcome;
    throw new Error(`Unhandled outcome '${_exhaustive}'`);
}
