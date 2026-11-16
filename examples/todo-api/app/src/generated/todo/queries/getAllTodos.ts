import { journalWriter, type Journal, type JournalStage } from '../../journal/journal.js';
import type { Runtime, SimulationFlag, DevExecuteFlag } from '../../utils/runtime.js';
import { getAllTodosFunctions } from '../../../todo/getAllTodosFunctions.js';
import type { TodoGateways } from '../todoGateways.js';
import type { TodoLookups } from '../todoLookups.js';
import type { GetAllTodosBag, TodoItem } from '../todoTypes.js';
import { BAG_VERSION } from '../todoTypes.js';

const MODULE = 'todo';
const QUERY = 'getAllTodos';

export type GetAllTodosDeps = Runtime & SimulationFlag & DevExecuteFlag & {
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
    let stage: JournalStage = 'beforePins';
    try {
        await journal(stage);

        stage = 'beforeResolve';

        await getAllTodosFunctions.setTodoList(bag, deps.lookups);

        stage = 'beforeReturn';
        await journal(stage);
        return { todoList: bag.todoList! };
    } catch (error) {
        try {
            await journal(stage, { error });
        } catch {
        }
        throw error;
    }
}
