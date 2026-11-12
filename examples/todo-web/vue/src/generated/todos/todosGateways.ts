import type { TodoListResult, UserNamesResult } from './todosTypes.js';

export interface TodosGateways {
    fetchTodos(categoryId: string): Promise<TodoListResult>
    fetchUserNames(): Promise<UserNamesResult>
    apiCreateTodo(description: string, categoryId: string, dueDate: string, assignee: string): Promise<boolean>
    apiToggleTodo(todoId: string): Promise<boolean>
    apiToggleAll(categoryId: string): Promise<boolean>
    apiUpdateTodo(todoId: string, description: string, dueDate: string): Promise<boolean>
    apiDeleteTodo(todoId: string): Promise<boolean>
    apiClearDone(categoryId: string): Promise<boolean>
}
