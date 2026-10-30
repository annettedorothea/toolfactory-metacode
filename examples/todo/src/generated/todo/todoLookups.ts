import type { TodoItem } from './todoTypes.js';

export interface TodoLookups {
    byCategory(categoryId?: string): Promise<TodoItem[]>
    hasCategory(categoryId: string): Promise<boolean>
    hasCategoryDescription(description: string): Promise<boolean>
}
