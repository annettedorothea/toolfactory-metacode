import { now } from '../../utils/now.js';
import { uuid } from '../../utils/uuid.js';
import { listTodosFunctions } from '../../../todo/listTodosFunctions.js';
import type { TodoLookups } from '../todoLookups.js';
import type { ListTodosBag, TodoItem } from '../todoTypes.js';

export type ListTodosDeps = {
    lookups: TodoLookups
};

export async function listTodos(
    categoryId: string | undefined,
    deps: ListTodosDeps
): Promise<{ items: TodoItem[] }> {
    const bag: ListTodosBag = {
        id: uuid(),
        timestamp: now(),
        categoryId,
    };

    await listTodosFunctions.query(bag, deps.lookups);
    return { items: bag.items! };
}
