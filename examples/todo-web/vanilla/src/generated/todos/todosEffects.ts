import type { TodoItem } from './todosTypes.js';

export interface TodosEffects {
    setRoute(args: { categoryId: string; categoryName: string; filter: string }): Promise<void>
    setTodos(args: { todoList: TodoItem[] }): Promise<void>
    setUserNames(args: { names: string[] }): Promise<void>
    setDraft(args: { value: string }): Promise<void>
    setDraftDueDate(args: { value: string }): Promise<void>
    setDraftAssignee(args: { value: string }): Promise<void>
    clearDraft(): Promise<void>
    beginEdit(args: { todoId: string; description: string; dueDate: string }): Promise<void>
    setEditedDescription(args: { description: string }): Promise<void>
    setEditedDueDate(args: { dueDate: string }): Promise<void>
    endEdit(): Promise<void>
}
