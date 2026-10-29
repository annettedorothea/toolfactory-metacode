import type { TodoViews } from './todoPorts.js';
import type { CreateCategoryBag, CreateCategoryOutcome } from './todoTypes.js';

/** Generated contract for handwritten createCategory logic. */
export interface CreateCategoryFunctions {
    choose(bag: CreateCategoryBag, views: TodoViews): Promise<CreateCategoryOutcome>
}
