import type { Category as CategoriesCategory } from '../categories/categoriesTypes.js';
import type { ErrorLookup } from './commonsTypes.js';

export interface CommonsLookups {
    categoryId(): Promise<string>
    categoryName(): Promise<string>
    filter(): Promise<string>
    loading(): Promise<boolean>
    error(): Promise<ErrorLookup>
    categoryById(categoryId: string): Promise<CategoriesCategory>
    loggedIn(): Promise<boolean>
    customerId(): Promise<string>
    role(): Promise<string>
}
