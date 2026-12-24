import type { TodoItem } from './todosTypes.js';

export interface TodosLookups {
    categoryId(): Promise<string>
    categoryName(): Promise<string>
    filter(): Promise<string>
    draft(): Promise<string>
    draftDueDate(): Promise<string>
    draftAssignee(): Promise<string>
    editingId(): Promise<string>
    editedDescription(): Promise<string>
    editedDueDate(): Promise<string>
    todos(): Promise<TodoItem[]>
    userNames(): Promise<string[]>
    todoById(todoId: string): Promise<TodoItem>
    loading(): Promise<boolean>
    loggedIn(): Promise<boolean>
    customerId(): Promise<string>
    role(): Promise<string>
}
