import type { Journal } from '../../journal/journal.js';
import { now } from '../../utils/now.js';
import { uuid } from '../../utils/uuid.js';
import { createTodoFunctions } from '../../../todo/createTodoFunctions.js';
import type { TodoEffects, TodoViews } from '../todoPorts.js';
import type { CreateTodoBag, CreateTodoOutcome, TodoItem } from '../todoTypes.js';
import { notifyCreated } from './notifyCreated.js';

const MODULE = 'todo';
const OPERATION = 'createTodo';

export type CreateTodoDeps = {
    views: TodoViews
    effects: TodoEffects
    journal: Journal
};

export async function createTodo(
    description: string,
    categoryId: string,
    deps: CreateTodoDeps
): Promise<{ todo: TodoItem }> {
    const bag: CreateTodoBag = {
        id: uuid(),
        timestamp: now(),
        description,
        categoryId,
    };

    bag.createdAt = await createTodoFunctions.pinCreatedAt(bag, deps.views);

    await deps.journal.init({
        module: MODULE,
        operation: OPERATION,
        bag: { ...bag }
    });

    let outcome: CreateTodoOutcome;
    try {
        outcome = await createTodoFunctions.choose(bag, deps.views);

        await deps.journal.choose({
            module: MODULE,
            operation: OPERATION,
            bag: { ...bag },
            outcome
        });
    } catch (error) {
        await deps.journal.choose({
            module: MODULE,
            operation: OPERATION,
            bag: { ...bag },
            error
        });
        throw error;
    }

    if (outcome === 'success') {
        const addTodoResult = await deps.effects.addTodo({
            id: bag.id!,
            description: bag.description!,
            done: bag.done!,
            categoryId: bag.categoryId!,
            createdAt: bag.createdAt!,
        });
        bag.todo = addTodoResult.todo;

        await deps.journal.effect({
            module: MODULE,
            operation: OPERATION,
            bag: { ...bag },
            outcome
        });

        await notifyCreated(deps);
        return { todo: bag.todo! };
    }

    const _exhaustive: never = outcome;
    throw new Error(`Unhandled outcome '${_exhaustive}'`);
}
