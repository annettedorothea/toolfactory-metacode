import type { Journal, JournalStage } from '../../journal/journal.js';
import { now } from '../../utils/now.js';
import { requireBagFields } from '../../utils/requireBagFields.js';
import { uuid } from '../../utils/uuid.js';
import { createTodoFunctions } from '../../../todo/createTodoFunctions.js';
import type { TodoEffects, TodoViews } from '../todoPorts.js';
import type { CreateTodoBag, CreateTodoOutcome,  } from '../todoTypes.js';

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
): Promise<{ todoId: string; description: string; done: boolean; createdAt: string }> {
    const bag: CreateTodoBag = {
        id: uuid(),
        timestamp: now(),
        description,
        categoryId,
    };
    let stage: JournalStage = 'beforeInit';
    try {
        await deps.journal.write({
            stage,
            module: MODULE,
            operation: OPERATION,
            bag
        });

        stage = 'beforeChoose';
        bag.createdAt = await createTodoFunctions.pinCreatedAt(bag, deps.views);
        bag.todoId = await createTodoFunctions.pinTodoId(bag, deps.views);
        await deps.journal.write({
            stage,
            module: MODULE,
            operation: OPERATION,
            bag
        });

        stage = 'beforeEffects';
        const outcome: CreateTodoOutcome = await createTodoFunctions.choose(bag, deps.views);
        await deps.journal.write({
            stage,
            module: MODULE,
            operation: OPERATION,
            bag,
            outcome
        });
        if (outcome === 'success') {
            requireBagFields(bag, ['todoId', 'description', 'done', 'categoryId', 'createdAt'] as const);
            await deps.effects.addTodo({
                todoId: bag.todoId,
                description: bag.description,
                done: bag.done,
                categoryId: bag.categoryId,
                createdAt: bag.createdAt,
            });
            requireBagFields(bag, ['todoId', 'description', 'done', 'createdAt'] as const);
            return { todoId: bag.todoId, description: bag.description, done: bag.done, createdAt: bag.createdAt };
        }
        const _exhaustive: never = outcome;
        throw new Error(`Unhandled outcome '${_exhaustive}'`);
    } catch (error) {
        await deps.journal.write({
            stage,
            module: MODULE,
            operation: OPERATION,
            bag,
            error
        });
        throw error;
    }
}
