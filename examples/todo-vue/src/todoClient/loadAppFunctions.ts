import type { LoadAppFunctions } from '../generated/todoClient/loadAppFunctions.js';

const DEFAULT_NAME = 'defaultCategory';

export const loadAppFunctions: LoadAppFunctions = {
    async resolve(bag, _lookups, gateways) {
        const requested = bag.categoryName.trim() || DEFAULT_NAME;
        const categories = (await gateways.fetchCategories()).categories;
        const category =
            categories.find((c) => c.name === requested) ??
            categories.find((c) => c.name === DEFAULT_NAME) ??
            categories[0];
        if (!category) {
            throw new Error('no categories available');
        }
        bag.categories = categories;
        bag.categoryId = category.categoryId;
        bag.categoryName = category.name;
        bag.todoList = (await gateways.fetchTodos(category.categoryId)).todoList;
        return 'ok';
    }
};
