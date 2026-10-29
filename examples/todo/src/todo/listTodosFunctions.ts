import type { ListTodosFunctions } from '../generated/todo/listTodosFunctions.js';

export const listTodosFunctions: ListTodosFunctions = {
    read(bag, views) {
        bag.items = views.byCategory(bag.categoryId);
    }
};
