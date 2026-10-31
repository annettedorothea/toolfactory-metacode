import { APP_VERSION, type Journal, type JournalStage } from '../../journal/journal.js';
import type { Runtime } from '../../utils/runtime.js';
import type { Transaction } from '../../utils/transaction.js';
import { toggleTodoFunctions } from '../../../todoClient/toggleTodoFunctions.js';
import { loadTodosReady } from './loadTodosReady.js';
import type { TodoClientLookups } from '../todoClientLookups.js';
import type { TodoClientEffects } from '../todoClientEffects.js';
import type { TodoClientGateways } from '../todoClientGateways.js';
import type { ToggleTodoBag, ToggleTodoOutcome } from '../todoClientTypes.js';
import { BAG_VERSION } from '../todoClientTypes.js';

const MODULE = 'todoClient';
const COMMAND = 'toggleTodo';

export type ToggleTodoDeps = Runtime & {
    lookups: TodoClientLookups
    effects: TodoClientEffects
    gateways: TodoClientGateways
    journal: Journal
    transaction: Transaction
};

export async function toggleTodo(
    todoId: string,
    categoryId: string,
    filter: string,
    deps: ToggleTodoDeps
): Promise<void> {
    const bag: ToggleTodoBag = {
        id: deps.uuid(),
        timestamp: deps.now(),
        bagVersion: BAG_VERSION,
        todoId,
        categoryId,
        filter,
    };
    let stage: JournalStage = 'beforePins';
    try {
        await deps.transaction.begin();
        await deps.journal.write({
            stage,
            module: MODULE,
            command: COMMAND,
            bagVersion: bag.bagVersion,
            appVersion: APP_VERSION,
            bag,
        });

        stage = 'beforeResolve';
        await deps.journal.write({
            stage,
            module: MODULE,
            command: COMMAND,
            bagVersion: bag.bagVersion,
            appVersion: APP_VERSION,
            bag,
        });

        stage = 'afterResolve';
        const outcome: ToggleTodoOutcome = await toggleTodoFunctions.resolve(bag, deps.lookups, deps.gateways);
        await deps.journal.write({
            stage,
            module: MODULE,
            command: COMMAND,
            bagVersion: bag.bagVersion,
            appVersion: APP_VERSION,
            bag,
            outcome,
        });
        if (outcome === 'success') {
            stage = 'beforeReturn';
            await deps.journal.write({
                stage,
                module: MODULE,
                command: COMMAND,
                bagVersion: bag.bagVersion,
                appVersion: APP_VERSION,
                bag,
                outcome,
            });
            await deps.transaction.commit();
            await loadTodosReady(bag.categoryId, bag.filter, deps);
            return;
        }
        const _exhaustive: never = outcome;
        throw new Error(`Unhandled outcome '${_exhaustive}'`);
    } catch (error) {
        await deps.journal.write({
            stage,
            module: MODULE,
            command: COMMAND,
            bagVersion: bag.bagVersion,
            appVersion: APP_VERSION,
            bag,
            error,
        });
        await deps.transaction.rollback();
        throw error;
    }
}

export async function applyToggleTodoEffects(
    outcome: ToggleTodoOutcome,
    bag: ToggleTodoBag,
    effects: TodoClientEffects
): Promise<void> {
    if (outcome === 'success') {
        return;
    }
    const _exhaustive: never = outcome;
    throw new Error(`Unhandled outcome '${_exhaustive}'`);
}
