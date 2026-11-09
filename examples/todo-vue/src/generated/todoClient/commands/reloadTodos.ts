import { APP_VERSION, type Journal, type JournalStage } from '../../journal/journal.js';
import { requireBagFields } from '../../utils/requireBagFields.js';
import type { Runtime } from '../../utils/runtime.js';
import type { Transaction } from '../../utils/transaction.js';
import { reloadTodosFunctions } from '../../../todoClient/reloadTodosFunctions.js';
import type { TodoClientLookups } from '../todoClientLookups.js';
import type { TodoClientEffects } from '../todoClientEffects.js';
import type { TodoClientGateways } from '../todoClientGateways.js';
import type { ReloadTodosBag, ReloadTodosOutcome } from '../todoClientTypes.js';
import { BAG_VERSION } from '../todoClientTypes.js';

const MODULE = 'todoClient';
const COMMAND = 'reloadTodos';

export type ReloadTodosDeps = Runtime & {
    lookups: TodoClientLookups
    effects: TodoClientEffects
    gateways: TodoClientGateways
    journal: Journal
    transaction: Transaction
};

export type ReloadTodosCallOptions = {
    id?: string
    timestamp?: string
};

export async function reloadTodos(
    categoryId: string,
    categoryName: string,
    filter: string,
    deps: ReloadTodosDeps,
    options?: ReloadTodosCallOptions
): Promise<void> {
    const bag: ReloadTodosBag = {
        id: options?.id ?? deps.uuid(),
        timestamp: options?.timestamp ?? deps.now(),
        bagVersion: BAG_VERSION,
        categoryId,
        categoryName,
        filter,
    };
    return executeReloadTodos(bag, deps);
}

export async function executeReloadTodos(
    bag: ReloadTodosBag,
    deps: ReloadTodosDeps
): Promise<void> {
    let stage: JournalStage = 'beforePins';
    let outcome: ReloadTodosOutcome;
    await deps.transaction.begin();
    try {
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
        outcome = await reloadTodosFunctions.resolve(bag, deps.lookups, deps.gateways);
        await deps.journal.write({
            stage,
            module: MODULE,
            command: COMMAND,
            bagVersion: bag.bagVersion,
            appVersion: APP_VERSION,
            bag,
            outcome,
        });
        await applyReloadTodosEffects(outcome, bag, deps.effects);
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
    } catch (error) {
        try {
            await deps.journal.write({
                stage,
                module: MODULE,
                command: COMMAND,
                bagVersion: bag.bagVersion,
                appVersion: APP_VERSION,
                bag,
                error,
            });
        } catch {
        }
        await deps.transaction.rollback();
        throw error;
    }
    if (outcome === 'ok') {
            return;
    }
    const _exhaustive: never = outcome;
    throw new Error(`Unhandled outcome '${_exhaustive}'`);
}

export async function applyReloadTodosEffects(outcome: ReloadTodosOutcome, bag: ReloadTodosBag, effects: TodoClientEffects): Promise<void> {
    if (outcome === 'ok') {
        requireBagFields(bag, ['categoryId', 'categoryName', 'filter'] as const);
        await effects.setRoute({
            categoryId: bag.categoryId,
            categoryName: bag.categoryName,
            filter: bag.filter,
        });
        requireBagFields(bag, ['todoList'] as const);
        await effects.setTodos({
            todoList: bag.todoList,
        });
        return;
    }
    const _exhaustive: never = outcome;
    throw new Error(`Unhandled outcome '${_exhaustive}'`);
}
