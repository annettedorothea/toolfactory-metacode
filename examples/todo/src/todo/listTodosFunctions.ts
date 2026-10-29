import type { ListTodosFunctions } from '../generated/todo/listTodosFunctions.js';

export const listTodosFunctions: ListTodosFunctions = {
    async read(bag, views) {
        bag.items = await views.byCategory(bag.categoryId);
    }
};
