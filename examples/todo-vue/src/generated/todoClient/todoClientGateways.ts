import type { CategoriesResult, TodoListResult, Category, UpdateCategoryResult } from './todoClientTypes.js';

export interface TodoClientGateways {
    fetchCategories(): Promise<CategoriesResult>
    fetchTodos(categoryId: string): Promise<TodoListResult>
    apiCreateCategory(name: string): Promise<Category>
    apiUpdateCategory(categoryId: string, name: string): Promise<UpdateCategoryResult>
    apiDeleteCategory(categoryId: string): Promise<boolean>
    apiCreateTodo(description: string, categoryId: string, dueDate: string): Promise<boolean>
    apiToggleTodo(todoId: string): Promise<boolean>
    apiToggleAll(categoryId: string): Promise<boolean>
    apiUpdateTodo(todoId: string, description: string, dueDate: string): Promise<boolean>
    apiDeleteTodo(todoId: string): Promise<boolean>
    apiClearDone(categoryId: string): Promise<boolean>
}
