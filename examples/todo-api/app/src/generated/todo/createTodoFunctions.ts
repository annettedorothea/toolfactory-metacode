import type { CreateTodoBag } from './todoTypes.js';

export interface CreateTodoFunctions {
    ensureCategoryPresent(bag: CreateTodoBag): Promise<void>
}
