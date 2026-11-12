import type { TodoItem, Category } from './todoClientTypes.js';

export interface TodoClientLookups {
    draft(): Promise<string>
    draftDueDate(): Promise<string>
    categoryDraft(): Promise<string>
    currentCategoryId(): Promise<string>
    currentCategoryName(): Promise<string>
    currentFilter(): Promise<string>
    todos(): Promise<TodoItem[]>
    categories(): Promise<Category[]>
    editingId(): Promise<string>
    editedDescription(): Promise<string>
    editedDueDate(): Promise<string>
    editingCategoryId(): Promise<string>
    editedCategoryName(): Promise<string>
}
