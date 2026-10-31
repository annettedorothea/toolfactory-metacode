import { APP_VERSION, type Journal, type JournalStage } from '../../journal/journal.js';
import { now } from '../../utils/now.js';
import { uuid } from '../../utils/uuid.js';
import { getAllTodosFunctions } from '../../../todo/getAllTodosFunctions.js';
import type { TodoGateways } from '../todoGateways.js';
import type { TodoLookups } from '../todoLookups.js';
import type { GetAllTodosBag, TodoItem } from '../todoTypes.js';
import { BAG_VERSION } from '../todoTypes.js';

const MODULE = 'todo';
const QUERY = 'getAllTodos';

export type GetAllTodosDeps = {
    lookups: TodoLookups
    gateways: TodoGateways
    journal: Journal
};

export async function getAllTodos(
    categoryId: string,
    deps: GetAllTodosDeps
): Promise<{ todoList: TodoItem[] }> {
    const bag: GetAllTodosBag = {
        id: uuid(),
        timestamp: now(),
        bagVersion: BAG_VERSION,
        categoryId,
    };
    let stage: JournalStage = 'beforePins';
    try {
        await deps.journal.write({
            stage,
            module: MODULE,
            query: QUERY,
            bagVersion: bag.bagVersion,
            appVersion: APP_VERSION,
            bag,
        });

        await getAllTodosFunctions.query(bag, deps.lookups, deps.gateways);
        stage = 'beforeReturn';
        await deps.journal.write({
            stage,
            module: MODULE,
            query: QUERY,
            bagVersion: bag.bagVersion,
            appVersion: APP_VERSION,
            bag,
        });
        return { todoList: bag.todoList! };
    } catch (error) {
        await deps.journal.write({
            stage,
            module: MODULE,
            query: QUERY,
            bagVersion: bag.bagVersion,
            appVersion: APP_VERSION,
            bag,
            error,
        });
        throw error;
    }
}
