import type { SubmitRenameCategoryFunctions } from '../generated/todoClient/submitRenameCategoryFunctions.js';

export const submitRenameCategoryFunctions: SubmitRenameCategoryFunctions = {
    async setCategoryId(bag, _lookups) {
        bag.categoryId = bag.targetCategoryId;
    },
    async setCategories(bag, _lookups) {
        bag.categories = bag.categoriesResult!.categories;
    },
    async setCategoryName(bag, _lookups) {
        const result = bag.updateResult!;
        if (result.conflict || !result.category) {
            return;
        }
        if (bag.targetCategoryId === bag.activeCategoryId) {
            bag.categoryName = result.category.name;
            bag.categoryId = result.category.categoryId;
        } else {
            const active = bag.categories!.find((c) => c.categoryId === bag.activeCategoryId);
            bag.categoryId = active?.categoryId ?? result.category.categoryId;
            bag.categoryName = active?.name ?? result.category.name;
        }
    },
    async setTodoList(bag, _lookups) {
        bag.todoList = bag.todosResult!.todoList;
    },
    async resolveOutcome(bag, _lookups) {
        if (bag.updateResult?.conflict) {
            return 'conflict';
        }
        return 'success';
    }
};
