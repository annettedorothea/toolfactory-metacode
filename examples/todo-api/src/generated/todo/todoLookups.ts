import type { Todo, TodoItem } from './todoTypes.js';

export interface TodoLookups {
    hasCategory(categoryId: string): Promise<boolean>
    hasTodo(todoId: string): Promise<boolean>
    isDone(todoId: string): Promise<boolean>
    todosByCategory(categoryId: string): Promise<Todo[]>
    itemsByCategory(categoryId: string): Promise<TodoItem[]>
}
