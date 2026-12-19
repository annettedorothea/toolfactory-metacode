import type { CategoriesResult, Category, UpdateCategoryResult } from './categoriesTypes.js';

export interface CategoriesGateways {
    fetchCategories(): Promise<CategoriesResult>
    apiCreateCategory(name: string): Promise<Category>
    apiUpdateCategory(categoryId: string, name: string): Promise<UpdateCategoryResult>
    apiDeleteCategory(targetCategoryId: string): Promise<boolean>
}
