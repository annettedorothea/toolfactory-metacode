import type { TodoItem } from './todoTypes.js';

/** All views are async by default (no DSL flag). */
export interface TodoViews {
    byCategory(categoryId: string): Promise<TodoItem[]>
    hasCategory(categoryId: string): Promise<boolean>
}

/** All effects are async by default (no DSL flag). */
export interface TodoEffects {
    addTodo(args: { id: string; description: string; done: boolean; categoryId: string; createdAt: string }): Promise<{ todo: TodoItem }>
    addCategory(args: { categoryId: string }): Promise<void>
    markTodoCreated(): Promise<void>
}
