import type { Category } from './categoriesTypes.js';

export interface CategoriesEffects {
    setRoute(args: { categoryId: string; categoryName: string; filter: string }): Promise<void>
    setCategories(args: { categories: Category[] }): Promise<void>
    setCategoryDraft(args: { value: string }): Promise<void>
    clearCategoryDraft(): Promise<void>
    beginCategoryEdit(args: { categoryId: string; name: string }): Promise<void>
    setEditedCategoryName(args: { name: string }): Promise<void>
    endCategoryEdit(): Promise<void>
}
