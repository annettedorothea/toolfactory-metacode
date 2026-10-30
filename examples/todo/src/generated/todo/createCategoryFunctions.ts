import type { TodoViews } from './todoPorts.js';
import type { CreateCategoryBag, CreateCategoryOutcome } from './todoTypes.js';

export interface CreateCategoryFunctions {
    choose(bag: CreateCategoryBag, views: TodoViews): Promise<CreateCategoryOutcome>
}
