import type { CreateTodoBag } from './todoTypes.js';

export interface CreateTodoFunctions {
    ensureCanCreate(bag: CreateTodoBag): Promise<void>
    ensureCategoryPresent(bag: CreateTodoBag): Promise<void>
    ensureDueDateValid(bag: CreateTodoBag): Promise<void>
}
