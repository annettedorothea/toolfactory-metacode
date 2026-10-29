import type { TodoItem } from './todoTypes.js';

export interface TodoViews {
    byCategory(categoryId: string): TodoItem[]
    hasCategory(categoryId: string): boolean
}

export interface TodoEffects {
    addTodo(args: { id: string; description: string; done: boolean; categoryId: string; createdAt: string }): { todo: TodoItem }
    addCategory(args: { categoryId: string }): void
    markTodoCreated(): void
}
