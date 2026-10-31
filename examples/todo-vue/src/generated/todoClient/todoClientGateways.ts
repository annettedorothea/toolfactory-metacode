import type { TodoListResult } from './todoClientTypes.js';

export interface TodoClientGateways {
    fetchTodos(categoryId: string): Promise<TodoListResult>
    apiCreateCategory(categoryId: string): Promise<boolean>
    apiCreateTodo(description: string, categoryId: string): Promise<boolean>
    apiToggleTodo(todoId: string): Promise<boolean>
    apiToggleAll(categoryId: string): Promise<boolean>
    apiUpdateTodo(todoId: string, description: string): Promise<boolean>
    apiDeleteTodo(todoId: string): Promise<boolean>
    apiClearDone(categoryId: string): Promise<boolean>
}
