import type { RenameCategoryFunctions } from '../generated/todoClient/renameCategoryFunctions.js';

export const renameCategoryFunctions: RenameCategoryFunctions = {
    async resolve(bag, _lookups, gateways) {
        const name = bag.name.trim();
        if (name.length === 0) {
            return 'empty';
        }
        try {
            const updated = await gateways.apiUpdateCategory(bag.targetCategoryId, name);
            bag.categories = (await gateways.fetchCategories()).categories;
            if (bag.targetCategoryId === bag.activeCategoryId) {
                bag.categoryId = updated.categoryId;
                bag.categoryName = updated.name;
                bag.todoList = (await gateways.fetchTodos(updated.categoryId)).todoList;
            } else {
                const active = bag.categories.find((c) => c.categoryId === bag.activeCategoryId);
                bag.categoryId = active?.categoryId ?? updated.categoryId;
                bag.categoryName = active?.name ?? updated.name;
                bag.todoList = (await gateways.fetchTodos(bag.categoryId)).todoList;
            }
            return 'success';
        } catch (error) {
            if (error instanceof Error && /failed: 409\b/.test(error.message)) {
                return 'conflict';
            }
            throw error;
        }
    }
};
