import type { TodoItem } from './todoTypes.js';

export interface TodoViews {
    byCategory(categoryId?: string): Promise<TodoItem[]>
    hasCategory(categoryId: string): Promise<boolean>
    hasCategoryDescription(description: string): Promise<boolean>
}

export interface TodoEffects {
    addTodo(args: { todoId: string; description: string; done: boolean; categoryId?: string; createdAt: string }): Promise<void>
    addCategory(args: { categoryId: string; description: string }): Promise<void>
}
