import { editedCategory } from '../controls/editedCategory.js';
import { categoryItem } from '../controls/categoryItem.js';
import { deleteCategory } from '../controls/deleteCategory.js';
import { toggleAll } from '../controls/toggleAll.js';
import { toggleTodo } from '../controls/toggleTodo.js';
import { todoItem } from '../controls/todoItem.js';
import { deleteTodo } from '../controls/deleteTodo.js';
import { itemsLeft } from '../controls/itemsLeft.js';
import { clearDone } from '../controls/clearDone.js';
import { renderNewCategory } from '../forms/newCategory.js';
import { renderNewTodo } from '../forms/newTodo.js';
import { renderEditTodo } from '../forms/editTodo.js';
import { renderFilters } from '../forms/filters.js';

export function htmlEditedCategory(args: { value?: string; checked?: boolean; item?: Record<string, unknown>; views?: Record<string, Record<string, unknown>>; class?: string; label?: string } = {}): string {
    return editedCategory(args);
}

export function htmlCategoryItem(args: { value?: string; checked?: boolean; item?: Record<string, unknown>; views?: Record<string, Record<string, unknown>>; class?: string; label?: string } = {}): string {
    return categoryItem(args);
}

export function htmlDeleteCategory(args: { value?: string; checked?: boolean; item?: Record<string, unknown>; views?: Record<string, Record<string, unknown>>; class?: string; label?: string } = {}): string {
    return deleteCategory(args);
}

export function htmlNewCategory(args: Record<string, unknown> = {}): string {
    return renderNewCategory(args as never);
}

export function htmlNewTodo(args: Record<string, unknown> = {}): string {
    return renderNewTodo(args as never);
}

export function htmlToggleAll(args: { value?: string; checked?: boolean; item?: Record<string, unknown>; views?: Record<string, Record<string, unknown>>; class?: string; label?: string } = {}): string {
    return toggleAll(args);
}

export function htmlToggleTodo(args: { value?: string; checked?: boolean; item?: Record<string, unknown>; views?: Record<string, Record<string, unknown>>; class?: string; label?: string } = {}): string {
    return toggleTodo(args);
}

export function htmlEditTodo(args: Record<string, unknown> = {}): string {
    return renderEditTodo(args as never);
}

export function htmlTodoItem(args: { value?: string; checked?: boolean; item?: Record<string, unknown>; views?: Record<string, Record<string, unknown>>; class?: string; label?: string } = {}): string {
    return todoItem(args);
}

export function htmlDeleteTodo(args: { value?: string; checked?: boolean; item?: Record<string, unknown>; views?: Record<string, Record<string, unknown>>; class?: string; label?: string } = {}): string {
    return deleteTodo(args);
}

export function htmlItemsLeft(args: { value?: string; checked?: boolean; item?: Record<string, unknown>; views?: Record<string, Record<string, unknown>>; class?: string; label?: string } = {}): string {
    return itemsLeft(args);
}

export function htmlFilters(args: Record<string, unknown> = {}): string {
    return renderFilters(args as never);
}

export function htmlClearDone(args: { value?: string; checked?: boolean; item?: Record<string, unknown>; views?: Record<string, Record<string, unknown>>; class?: string; label?: string } = {}): string {
    return clearDone(args);
}
