import { APP_VERSION, type Journal, type JournalStage } from '../../journal/journal.js';
import { now } from '../../utils/now.js';
import { requireBagFields } from '../../utils/requireBagFields.js';
import type { Transaction } from '../../utils/transaction.js';
import { uuid } from '../../utils/uuid.js';
import { toggleTodoFunctions } from '../../../todo/toggleTodoFunctions.js';
import type { TodoLookups } from '../todoLookups.js';
import type { TodoEffects } from '../todoEffects.js';
import type { TodoGateways } from '../todoGateways.js';
import type { ToggleTodoBag, ToggleTodoOutcome, Todo } from '../todoTypes.js';
import { BAG_VERSION } from '../todoTypes.js';

const MODULE = 'todo';
const COMMAND = 'toggleTodo';

export type ToggleTodoDeps = {
    lookups: TodoLookups
    effects: TodoEffects
    gateways: TodoGateways
    journal: Journal
    transaction: Transaction
};

export async function toggleTodo(
    todoId: string,
    deps: ToggleTodoDeps
): Promise<{ todo: Todo }> {
    const bag: ToggleTodoBag = {
        id: uuid(),
        timestamp: now(),
        bagVersion: BAG_VERSION,
        todoId,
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
        bag.updatedDateTime = await toggleTodoFunctions.pinUpdatedDateTime(bag, deps.lookups);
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
            requireBagFields(bag, ['todoId', 'done', 'updatedDateTime'] as const);
            bag.todo = await deps.effects.toggleTodo({
                todoId: bag.todoId,
                done: bag.done,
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
            return { todo: bag.todo! };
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
    effects: TodoEffects
): Promise<void> {
    if (outcome === 'success') {
        requireBagFields(bag, ['todoId', 'done', 'updatedDateTime'] as const);
        bag.todo = await effects.toggleTodo({
            todoId: bag.todoId,
            done: bag.done,
            updatedDateTime: bag.updatedDateTime,
        });
        return;
    }
    const _exhaustive: never = outcome;
    throw new Error(`Unhandled outcome '${_exhaustive}'`);
}
