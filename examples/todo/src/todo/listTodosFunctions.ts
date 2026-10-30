import type { ListTodosFunctions } from '../generated/todo/listTodosFunctions.js';

export const listTodosFunctions: ListTodosFunctions = {
    async query(bag, lookups) {
        bag.items = await lookups.byCategory(bag.categoryId);
    }
};
