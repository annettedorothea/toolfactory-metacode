import { APP_VERSION, type Journal, type JournalStage } from '../../journal/journal.js';
import type { Runtime } from '../../utils/runtime.js';
import type { Transaction } from '../../utils/transaction.js';
import { newTodoKeyPressedFunctions } from '../../../todoClient/newTodoKeyPressedFunctions.js';
import { createTodo } from './createTodo.js';
import type { TodoClientLookups } from '../todoClientLookups.js';
import type { TodoClientEffects } from '../todoClientEffects.js';
import type { TodoClientGateways } from '../todoClientGateways.js';
import type { NewTodoKeyPressedBag, NewTodoKeyPressedOutcome } from '../todoClientTypes.js';
import { BAG_VERSION } from '../todoClientTypes.js';

const MODULE = 'todoClient';
const COMMAND = 'newTodoKeyPressed';

export type NewTodoKeyPressedDeps = Runtime & {
    lookups: TodoClientLookups
    effects: TodoClientEffects
    gateways: TodoClientGateways
    journal: Journal
    transaction: Transaction
};

export async function newTodoKeyPressed(
    keyCode: number,
    description: string,
    categoryId: string,
    filter: string,
    deps: NewTodoKeyPressedDeps
): Promise<void> {
    const bag: NewTodoKeyPressedBag = {
        id: deps.uuid(),
        timestamp: deps.now(),
        bagVersion: BAG_VERSION,
        keyCode,
        description,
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
        const outcome: NewTodoKeyPressedOutcome = await newTodoKeyPressedFunctions.resolve(bag, deps.lookups, deps.gateways);
        await deps.journal.write({
            stage,
            module: MODULE,
            command: COMMAND,
            bagVersion: bag.bagVersion,
            appVersion: APP_VERSION,
            bag,
            outcome,
        });
        if (outcome === 'enter') {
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
            await createTodo(bag.description, bag.categoryId, bag.filter, deps);
            return;
        }
        if (outcome === 'esc') {
            await deps.effects.clearDraft();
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
            return;
        }
        if (outcome === 'other') {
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

export async function applyNewTodoKeyPressedEffects(
    outcome: NewTodoKeyPressedOutcome,
    bag: NewTodoKeyPressedBag,
    effects: TodoClientEffects
): Promise<void> {
    if (outcome === 'enter') {
        return;
    }
    if (outcome === 'esc') {
        await effects.clearDraft();
        return;
    }
    if (outcome === 'other') {
        return;
    }
    const _exhaustive: never = outcome;
    throw new Error(`Unhandled outcome '${_exhaustive}'`);
}
