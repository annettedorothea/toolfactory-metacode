import type { CreateCategoryFunctions } from '../generated/todoClient/createCategoryFunctions.js';

export const createCategoryFunctions: CreateCategoryFunctions = {
    async resolve(bag, _lookups, gateways) {
        const name = bag.name.trim();
        if (name.length === 0) {
            return 'empty';
        }
        const category = await gateways.apiCreateCategory(name);
        bag.categories = (await gateways.fetchCategories()).categories;
        bag.categoryId = category.categoryId;
        bag.categoryName = category.name;
        bag.todoList = (await gateways.fetchTodos(category.categoryId)).todoList;
        return 'success';
    }
};
