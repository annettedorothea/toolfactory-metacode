import type { Category } from './categoriesTypes.js';

export interface CategoriesLookups {
    categoryId(): Promise<string>
    categoryName(): Promise<string>
    filter(): Promise<string>
    categories(): Promise<Category[]>
    categoryById(categoryId: string): Promise<Category>
    categoryDraft(): Promise<string>
    editingCategoryId(): Promise<string>
    editedCategoryName(): Promise<string>
    role(): Promise<string>
}
