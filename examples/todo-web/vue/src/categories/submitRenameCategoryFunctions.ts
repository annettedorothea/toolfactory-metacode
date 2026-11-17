import type { SubmitRenameCategoryFunctions } from '../generated/categories/submitRenameCategoryFunctions.js';

export const submitRenameCategoryFunctions: SubmitRenameCategoryFunctions = {
    async computeCategoryName(bag) {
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
    async resolveOutcome(bag) {
        if (bag.updateResult?.conflict) {
            return 'conflict';
        }
        return 'success';
    }
};
