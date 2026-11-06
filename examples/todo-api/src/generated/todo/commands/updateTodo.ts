import { APP_VERSION, type Journal, type JournalStage } from '../../journal/journal.js';
import { requireBagFields } from '../../utils/requireBagFields.js';
import type { Runtime } from '../../utils/runtime.js';
import type { Transaction } from '../../utils/transaction.js';
import { updateTodoFunctions } from '../../../todo/updateTodoFunctions.js';
import type { TodoLookups } from '../todoLookups.js';
import type { TodoEffects } from '../todoEffects.js';
import type { TodoGateways } from '../todoGateways.js';
import type { UpdateTodoBag, UpdateTodoOutcome } from '../todoTypes.js';
import { BAG_VERSION } from '../todoTypes.js';

const MODULE = 'todo';
const COMMAND = 'updateTodo';

export type UpdateTodoDeps = Runtime & {
    lookups: TodoLookups
    effects: TodoEffects
    gateways: TodoGateways
    journal: Journal
    transaction: Transaction
};

export async function updateTodo(
    todoId: string,
    description: string,
    deps: UpdateTodoDeps
): Promise<void> {
    const bag: UpdateTodoBag = {
        id: deps.uuid(),
        timestamp: deps.now(),
        bagVersion: BAG_VERSION,
        todoId,
        description,
    };
    let stage: JournalStage = 'beforePins';
    let outcome: UpdateTodoOutcome;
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
        bag.updatedDateTime = await updateTodoFunctions.pinUpdatedDateTime(bag, deps.lookups);
        await deps.journal.write({
            stage,
            module: MODULE,
            command: COMMAND,
            bagVersion: bag.bagVersion,
            appVersion: APP_VERSION,
            bag,
        });

        stage = 'afterResolve';
        outcome = await updateTodoFunctions.resolve(bag, deps.lookups, deps.gateways);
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
            requireBagFields(bag, ['todoId', 'description', 'updatedDateTime'] as const);
            await deps.effects.updateTodo({
                todoId: bag.todoId,
                description: bag.description,
                updatedDateTime: bag.updatedDateTime,
            });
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
        } else {
            const _exhaustive: never = outcome;
            throw new Error(`Unhandled outcome '${_exhaustive}'`);
        }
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
    if (outcome === 'success') {
            return;
    }
    const _exhaustive: never = outcome;
    throw new Error(`Unhandled outcome '${_exhaustive}'`);
}

export async function applyUpdateTodoEffects(outcome: UpdateTodoOutcome, bag: UpdateTodoBag, effects: TodoEffects): Promise<void> {
    if (outcome === 'success') {
        requireBagFields(bag, ['todoId', 'description', 'updatedDateTime'] as const);
        await effects.updateTodo({
            todoId: bag.todoId,
            description: bag.description,
            updatedDateTime: bag.updatedDateTime,
        });
        return;
    }
    const _exhaustive: never = outcome;
    throw new Error(`Unhandled outcome '${_exhaustive}'`);
}
