import type { CategoryByNameResult, Category, TodoByIdResult, Todo, TodoItem } from './todoTypes.js';

export interface TodoLookups {
    hasCategory(categoryId: string): Promise<boolean>
    hasCategoryName(name: string): Promise<boolean>
    categoryByName(name: string): Promise<CategoryByNameResult>
    allCategories(): Promise<Category[]>
    hasTodo(todoId: string): Promise<boolean>
    isDone(todoId: string): Promise<boolean>
    todoById(todoId: string): Promise<TodoByIdResult>
    todosByCategory(categoryId: string): Promise<Todo[]>
    itemsByCategory(categoryId: string): Promise<TodoItem[]>
}
