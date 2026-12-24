import type { Category, Todo } from './todoTypes.js';

export interface TodoEffects {
    addCategory(args: { id: string; name: string }): Promise<Category>
    updateCategory(args: { categoryId: string; name: string }): Promise<Category>
    deleteCategory(args: { categoryId: string }): Promise<void>
    addTodo(args: { id: string; description: string; done: boolean; categoryId: string; createdDateTime: string; dueDate?: string; assignee?: string }): Promise<Todo>
    toggleTodo(args: { todoId: string; done: boolean; updatedDateTime: string }): Promise<Todo>
    completeOpenInCategory(args: { categoryId: string; updatedDateTime: string; assignee: string }): Promise<void>
    reopenAllInCategory(args: { categoryId: string; updatedDateTime: string; assignee: string }): Promise<void>
    updateTodo(args: { todoId: string; description: string; dueDate?: string; updatedDateTime: string }): Promise<void>
    deleteTodo(args: { todoId: string }): Promise<void>
    clearDone(args: { categoryId: string; assignee: string }): Promise<void>
    recordTodoCreatedNotification(args: { description: string }): Promise<void>
}
