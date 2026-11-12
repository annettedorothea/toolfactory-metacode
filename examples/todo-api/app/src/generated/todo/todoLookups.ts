import type { CategoryByNameResult, Category, Todo, TodoItem } from './todoTypes.js';

export interface TodoLookups {
    hasCategory(categoryId: string): Promise<boolean>
    hasCategoryName(name: string): Promise<boolean>
    categoryByName(name: string): Promise<CategoryByNameResult>
    allCategories(): Promise<Category[]>
    hasTodo(todoId: string): Promise<boolean>
    isDone(todoId: string): Promise<boolean>
    todosByCategory(categoryId: string): Promise<Todo[]>
    itemsByCategory(categoryId: string): Promise<TodoItem[]>
}
