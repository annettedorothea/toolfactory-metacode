import type { TodoItem } from './todoClientTypes.js';

export interface TodoClientLookups {
    draft(): Promise<string>
    currentCategoryId(): Promise<string>
    currentFilter(): Promise<string>
    todos(): Promise<TodoItem[]>
    editingId(): Promise<string>
    editedDescription(): Promise<string>
}
