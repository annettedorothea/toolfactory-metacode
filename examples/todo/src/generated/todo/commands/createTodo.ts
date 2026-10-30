import type { Journal, JournalStage } from '../../journal/journal.js';
import { now } from '../../utils/now.js';
import { requireBagFields } from '../../utils/requireBagFields.js';
import { uuid } from '../../utils/uuid.js';
import { createTodoFunctions } from '../../../todo/createTodoFunctions.js';
import type { TodoLookups } from '../todoLookups.js';
import type { TodoEffects } from '../todoEffects.js';
import type { TodoGateways } from '../todoGateways.js';
import type { CreateTodoBag, CreateTodoOutcome, CreateTodoReturnBag, TodoItem } from '../todoTypes.js';
import { MODULE_VERSION } from '../todoTypes.js';

const MODULE = 'todo';
const COMMAND = 'createTodo';

export type CreateTodoDeps = {
    lookups: TodoLookups
    effects: TodoEffects
    gateways: TodoGateways
    journal: Journal
};

export async function applyCreateTodoEffects(
    outcome: CreateTodoOutcome,
    bag: CreateTodoBag,
    effects: TodoEffects
): Promise<CreateTodoReturnBag> {
    const returns: CreateTodoReturnBag = {};
    if (outcome === 'success') {
        requireBagFields(bag, ['todoId', 'description', 'done', 'createdAt'] as const);
        returns.addTodo = await effects.addTodo({
            todoId: bag.todoId,
            description: bag.description,
            done: bag.done,
            categoryId: bag.categoryId,
            createdAt: bag.createdAt,
        });
        return returns;
    }
    const _exhaustive: never = outcome;
    throw new Error(`Unhandled outcome '${_exhaustive}'`);
}

export async function createTodo(
    description: string,
    categoryId: string | undefined,
    deps: CreateTodoDeps
): Promise<TodoItem | undefined> {
    const bag: CreateTodoBag = {
        id: uuid(),
        timestamp: now(),
        version: MODULE_VERSION,
        description,
        categoryId,
    };
    let stage: JournalStage = 'beforeInit';
    try {
        await deps.journal.write({
            stage,
            module: MODULE,
            command: COMMAND,
            version: bag.version,
            bag,
        });

        stage = 'beforeChoose';
        bag.createdAt = await createTodoFunctions.pinCreatedAt(bag, deps.lookups);
        bag.todoId = await createTodoFunctions.pinTodoId(bag, deps.lookups);
        await deps.journal.write({
            stage,
            module: MODULE,
            command: COMMAND,
            version: bag.version,
            bag,
        });

        stage = 'beforeEffects';
        const outcome: CreateTodoOutcome = await createTodoFunctions.choose(bag, deps.lookups, deps.gateways);
        await deps.journal.write({
            stage,
            module: MODULE,
            command: COMMAND,
            version: bag.version,
            bag,
            outcome,
        });
        if (outcome === 'success') {
            const returnBag = await applyCreateTodoEffects(outcome, bag, deps.effects);
            stage = 'afterEffects';
            await deps.journal.write({
                stage,
                module: MODULE,
                command: COMMAND,
                version: bag.version,
                bag,
                outcome,
                returns: returnBag,
            });
            return returnBag.addTodo;
        }
        const _exhaustive: never = outcome;
        throw new Error(`Unhandled outcome '${_exhaustive}'`);
    } catch (error) {
        await deps.journal.write({
            stage,
            module: MODULE,
            command: COMMAND,
            version: bag.version,
            bag,
            error,
        });
        throw error;
    }
}
