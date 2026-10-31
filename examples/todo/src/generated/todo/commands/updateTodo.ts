import { APP_VERSION, type Journal, type JournalStage } from '../../journal/journal.js';
import { now } from '../../utils/now.js';
import { requireBagFields } from '../../utils/requireBagFields.js';
import type { Transaction } from '../../utils/transaction.js';
import { uuid } from '../../utils/uuid.js';
import { updateTodoFunctions } from '../../../todo/updateTodoFunctions.js';
import type { TodoLookups } from '../todoLookups.js';
import type { TodoEffects } from '../todoEffects.js';
import type { TodoGateways } from '../todoGateways.js';
import type { UpdateTodoBag, UpdateTodoOutcome } from '../todoTypes.js';
import { BAG_VERSION } from '../todoTypes.js';

const MODULE = 'todo';
const COMMAND = 'updateTodo';

export type UpdateTodoDeps = {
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
        id: uuid(),
        timestamp: now(),
        bagVersion: BAG_VERSION,
        todoId,
        description,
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
        const outcome: UpdateTodoOutcome = await updateTodoFunctions.resolve(bag, deps.lookups, deps.gateways);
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

export async function applyUpdateTodoEffects(
    outcome: UpdateTodoOutcome,
    bag: UpdateTodoBag,
    effects: TodoEffects
): Promise<void> {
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
