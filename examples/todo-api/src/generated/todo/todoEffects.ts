import type { Category, Todo } from './todoTypes.js';

export interface TodoEffects {
    addCategory(args: { categoryId: string }): Promise<Category>
    addTodo(args: { todoId: string; description: string; done: boolean; categoryId: string; createdDateTime: string }): Promise<Todo>
    toggleTodo(args: { todoId: string; done: boolean; updatedDateTime: string }): Promise<Todo>
    toggleAll(args: { ids: string[]; done: boolean; updatedDateTime: string }): Promise<void>
    updateTodo(args: { todoId: string; description: string; updatedDateTime: string }): Promise<void>
    deleteTodo(args: { todoId: string }): Promise<void>
    clearDone(args: { categoryId: string }): Promise<void>
}
