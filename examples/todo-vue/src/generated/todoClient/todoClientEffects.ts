import type { TodoItem } from './todoClientTypes.js';

export interface TodoClientEffects {
    setRoute(args: { categoryId: string; filter: string }): Promise<void>
    setTodos(args: { todoList: TodoItem[] }): Promise<void>
    setDraft(args: { value: string }): Promise<void>
    clearDraft(): Promise<void>
    beginEdit(args: { todoId: string; description: string }): Promise<void>
    setEditedDescription(args: { description: string }): Promise<void>
    endEdit(): Promise<void>
}
