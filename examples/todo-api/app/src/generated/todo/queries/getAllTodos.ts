import { journalWriter, type Journal } from '../../journal/journal.js';
import type { Runtime, DevExecuteFlag } from '../../utils/runtime.js';
import { getAllTodosFunctions } from '../../../todo/getAllTodosFunctions.js';
import type { TodoGateways } from '../todoGateways.js';
import type { TodoLookups } from '../todoLookups.js';
import type { GetAllTodosBag, TodoItem } from '../todoTypes.js';
import { BAG_VERSION } from '../todoTypes.js';

const MODULE = 'todo';
const QUERY = 'getAllTodos';

export type GetAllTodosDeps = Runtime & DevExecuteFlag & {
    lookups: TodoLookups
    gateways: TodoGateways
    journal: Journal
};

export type GetAllTodosCallOptions = {
    id?: string
    timestamp?: string
    credential?: string
};

export async function getAllTodos(
    categoryId: string,
    deps: GetAllTodosDeps,
    options?: GetAllTodosCallOptions
): Promise<{ todoList: TodoItem[] }> {
    const bag: GetAllTodosBag = {
        id: options?.id ?? deps.uuid(),
        timestamp: options?.timestamp ?? deps.now(),
        bagVersion: BAG_VERSION,
        credential: options?.credential,
        categoryId,
    };
    return executeGetAllTodos(bag, deps);
}

export async function executeGetAllTodos(
    bag: GetAllTodosBag,
    deps: GetAllTodosDeps
): Promise<{ todoList: TodoItem[] }> {
    const journal = journalWriter(deps, { module: MODULE, query: QUERY }, bag);
    try {
        await journal('start');

        bag.categoryExists = await deps.lookups.hasCategory(bag.categoryId!);
        await getAllTodosFunctions.ensureCategoryPresent(bag);
        bag.items = await deps.lookups.itemsByCategory(bag.categoryId!);
        await getAllTodosFunctions.computeTodoList(bag);

        await journal('done');
        return { todoList: bag.todoList! };
    } catch (error) {
        try {
            await journal('failed', { error });
        } catch {
        }
        throw error;
    }
}
