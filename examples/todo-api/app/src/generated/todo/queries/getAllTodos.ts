import { APP_VERSION, type Journal, type JournalStage } from '../../journal/journal.js';
import { bagForJournal } from '../../utils/bagForJournal.js';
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
    let stage: JournalStage = 'beforePins';
    try {
        await deps.journal.write({
            stage,
            module: MODULE,
            query: QUERY,
            bagVersion: bag.bagVersion,
            appVersion: APP_VERSION,
            simulation: deps.simulation,
            devExecute: deps.devExecute,
            bag: bagForJournal(bag, deps),
        });

        stage = 'beforeResolve';

        await getAllTodosFunctions.setTodoList(bag, deps.lookups);

        stage = 'beforeReturn';
        await deps.journal.write({
            stage,
            module: MODULE,
            query: QUERY,
            bagVersion: bag.bagVersion,
            appVersion: APP_VERSION,
            simulation: deps.simulation,
            devExecute: deps.devExecute,
            bag: bagForJournal(bag, deps),
        });
        return { todoList: bag.todoList! };
    } catch (error) {
        try {
            await deps.journal.write({
                stage,
                module: MODULE,
                query: QUERY,
                bagVersion: bag.bagVersion,
                appVersion: APP_VERSION,
                simulation: deps.simulation,
                devExecute: deps.devExecute,
                bag: bagForJournal(bag, deps),
                error,
            });
        } catch {
        }
        throw error;
    }
}
