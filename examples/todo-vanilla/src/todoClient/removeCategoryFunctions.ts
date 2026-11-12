import type { RemoveCategoryFunctions } from '../generated/todoClient/removeCategoryFunctions.js';

const DEFAULT_NAME = 'defaultCategory';

export const removeCategoryFunctions: RemoveCategoryFunctions = {
    async setCategories(bag, _lookups) {
        bag.categories = bag.categoriesResult!.categories;
    },
    async setCategoryId(bag, _lookups) {
        const categories = bag.categories!;
        if (categories.length === 0) {
            throw new Error('no categories available after delete');
        }
        if (bag.targetCategoryId === bag.activeCategoryId) {
            const fallback = categories.find((c) => c.name === DEFAULT_NAME) ?? categories[0]!;
            bag.categoryId = fallback.categoryId;
            bag.categoryName = fallback.name;
        } else {
            const active = categories.find((c) => c.categoryId === bag.activeCategoryId);
            bag.categoryId = active?.categoryId ?? categories[0]!.categoryId;
            bag.categoryName = active?.name ?? categories[0]!.name;
        }
    },
    async setCategoryName(_bag, _lookups) {},
    async setTodoList(bag, _lookups) {
        bag.todoList = bag.todosResult!.todoList;
    },
    async resolveOutcome(_bag, _lookups) {
        return 'success';
    }
};
