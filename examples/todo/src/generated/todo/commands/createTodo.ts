import { APP_VERSION, type Journal, type JournalStage } from '../../journal/journal.js';
import { now } from '../../utils/now.js';
import { requireBagFields } from '../../utils/requireBagFields.js';
import type { Transaction } from '../../utils/transaction.js';
import { uuid } from '../../utils/uuid.js';
import { createTodoFunctions } from '../../../todo/createTodoFunctions.js';
import type { TodoLookups } from '../todoLookups.js';
import type { TodoEffects } from '../todoEffects.js';
import type { TodoGateways } from '../todoGateways.js';
import type { CreateTodoBag, CreateTodoOutcome, Todo } from '../todoTypes.js';
import { BAG_VERSION } from '../todoTypes.js';

const MODULE = 'todo';
const COMMAND = 'createTodo';

export type CreateTodoDeps = {
    lookups: TodoLookups
    effects: TodoEffects
    gateways: TodoGateways
    journal: Journal
    transaction: Transaction
};

export async function createTodo(
    description: string,
    categoryId: string,
    requestedId: string | undefined,
    deps: CreateTodoDeps
): Promise<{ todo: Todo }> {
    const bag: CreateTodoBag = {
        id: uuid(),
        timestamp: now(),
        bagVersion: BAG_VERSION,
        description,
        categoryId,
        requestedId,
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
        bag.createdDateTime = await createTodoFunctions.pinCreatedDateTime(bag, deps.lookups);
        bag.todoId = await createTodoFunctions.pinTodoId(bag, deps.lookups);
        await deps.journal.write({
            stage,
            module: MODULE,
            command: COMMAND,
            bagVersion: bag.bagVersion,
            appVersion: APP_VERSION,
            bag,
        });

        stage = 'afterResolve';
        const outcome: CreateTodoOutcome = await createTodoFunctions.resolve(bag, deps.lookups, deps.gateways);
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
            requireBagFields(bag, ['todoId', 'description', 'done', 'categoryId', 'createdDateTime'] as const);
            bag.todo = await deps.effects.addTodo({
                todoId: bag.todoId,
                description: bag.description,
                done: bag.done,
                categoryId: bag.categoryId,
                createdDateTime: bag.createdDateTime,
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

export async function applyCreateTodoEffects(
    outcome: CreateTodoOutcome,
    bag: CreateTodoBag,
    effects: TodoEffects
): Promise<void> {
    if (outcome === 'success') {
        requireBagFields(bag, ['todoId', 'description', 'done', 'categoryId', 'createdDateTime'] as const);
        bag.todo = await effects.addTodo({
            todoId: bag.todoId,
            description: bag.description,
            done: bag.done,
            categoryId: bag.categoryId,
            createdDateTime: bag.createdDateTime,
        });
        return;
    }
    const _exhaustive: never = outcome;
    throw new Error(`Unhandled outcome '${_exhaustive}'`);
}
