import type { Category as CategoriesCategory } from '../categories/categoriesTypes.js';

export interface CommonsLookups {
    categoryId(): Promise<string>
    categoryName(): Promise<string>
    filter(): Promise<string>
    loading(): Promise<boolean>
    categoryById(categoryId: string): Promise<CategoriesCategory>
}
