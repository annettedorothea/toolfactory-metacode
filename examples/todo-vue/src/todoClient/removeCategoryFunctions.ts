import type { RemoveCategoryFunctions } from '../generated/todoClient/removeCategoryFunctions.js';

const DEFAULT_NAME = 'defaultCategory';

export const removeCategoryFunctions: RemoveCategoryFunctions = {
    async resolve(bag, _lookups, gateways) {
        await gateways.apiDeleteCategory(bag.targetCategoryId);
        let categories = (await gateways.fetchCategories()).categories;
        if (categories.length === 0) {
            const created = await gateways.apiCreateCategory(DEFAULT_NAME);
            categories = (await gateways.fetchCategories()).categories;
            bag.categoryId = created.categoryId;
            bag.categoryName = created.name;
        } else if (bag.targetCategoryId === bag.activeCategoryId) {
            const fallback = categories.find((c) => c.name === DEFAULT_NAME) ?? categories[0]!;
            bag.categoryId = fallback.categoryId;
            bag.categoryName = fallback.name;
        } else {
            const active = categories.find((c) => c.categoryId === bag.activeCategoryId);
            bag.categoryId = active?.categoryId ?? categories[0]!.categoryId;
            bag.categoryName = active?.name ?? categories[0]!.name;
        }
        bag.categories = categories;
        bag.todoList = (await gateways.fetchTodos(bag.categoryId)).todoList;
        return 'success';
    }
};
