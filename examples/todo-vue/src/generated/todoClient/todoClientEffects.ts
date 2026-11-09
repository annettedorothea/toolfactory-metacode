import type { TodoItem, Category } from './todoClientTypes.js';

export interface TodoClientEffects {
    setRoute(args: { categoryId: string; categoryName: string; filter: string }): Promise<void>
    setTodos(args: { todoList: TodoItem[] }): Promise<void>
    setCategories(args: { categories: Category[] }): Promise<void>
    setDraft(args: { value: string }): Promise<void>
    setDraftDueDate(args: { value: string }): Promise<void>
    clearDraft(): Promise<void>
    setCategoryDraft(args: { value: string }): Promise<void>
    clearCategoryDraft(): Promise<void>
    beginEdit(args: { todoId: string; description: string; dueDate: string }): Promise<void>
    setEditedDescription(args: { description: string }): Promise<void>
    setEditedDueDate(args: { dueDate: string }): Promise<void>
    endEdit(): Promise<void>
    beginCategoryEdit(args: { categoryId: string; name: string }): Promise<void>
    setEditedCategoryName(args: { name: string }): Promise<void>
    endCategoryEdit(): Promise<void>
}
