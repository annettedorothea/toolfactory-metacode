import type { TodoItem } from './todosTypes.js';

export interface TodosLookups {
    draft(): Promise<string>
    draftDueDate(): Promise<string>
    draftAssignee(): Promise<string>
    currentCategoryId(): Promise<string>
    currentCategoryName(): Promise<string>
    currentFilter(): Promise<string>
    todos(): Promise<TodoItem[]>
    userNames(): Promise<string[]>
    editingId(): Promise<string>
    editedDescription(): Promise<string>
    editedDueDate(): Promise<string>
}
