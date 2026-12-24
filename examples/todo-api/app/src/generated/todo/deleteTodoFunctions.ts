import type { DeleteTodoBag } from './todoTypes.js';

export interface DeleteTodoFunctions {
    ensureCanDelete(bag: DeleteTodoBag): Promise<void>
}
