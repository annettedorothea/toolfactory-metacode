import { now } from '../../utils/now.js';
import { uuid } from '../../utils/uuid.js';
import { listTodosFunctions } from '../../../todo/listTodosFunctions.js';
import type { TodoViews } from '../todoPorts.js';
import type { ListTodosBag, TodoItem } from '../todoTypes.js';

export type ListTodosDeps = {
    views: TodoViews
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

    await listTodosFunctions.read(bag, deps.views);
    return { items: bag.items! };
}
