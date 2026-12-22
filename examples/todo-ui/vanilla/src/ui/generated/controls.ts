import { textField, checkbox, button, custom } from '../widgets/index.js';
import { renderNewCategory } from '../forms/newCategory.js';
import { renderNewTodo } from '../forms/newTodo.js';
import { renderEditTodo } from '../forms/editTodo.js';
import { renderFilters } from '../forms/filters.js';

export function htmlEditedCategory(args: { value?: string; checked?: boolean; item?: Record<string, unknown>; class?: string; label?: string } = {}): string {
    return textField({
        'data-ui': "editedCategory",
        value: args.value,
        class: args.class,

    });
}

export function htmlCategoryItem(args: { value?: string; checked?: boolean; item?: Record<string, unknown>; class?: string; label?: string } = {}): string {
    return custom({
        'data-ui': "categoryItem",
        item: args.item,
        class: args.class,
        label: args.label,

    });
}

export function htmlDeleteCategory(args: { value?: string; checked?: boolean; item?: Record<string, unknown>; class?: string; label?: string } = {}): string {
    return button({
        'data-ui': "deleteCategory",
        label: args.label ?? "deleteCategory",
        class: args.class,

    });
}

export function htmlNewCategory(args: Record<string, unknown> = {}): string {
    return renderNewCategory(args as never);
}

export function htmlNewTodo(args: Record<string, unknown> = {}): string {
    return renderNewTodo(args as never);
}

export function htmlToggleAll(args: { value?: string; checked?: boolean; item?: Record<string, unknown>; class?: string; label?: string } = {}): string {
    return checkbox({
        'data-ui': "toggleAll",
        checked: args.checked,
        class: args.class,

    });
}

export function htmlToggleTodo(args: { value?: string; checked?: boolean; item?: Record<string, unknown>; class?: string; label?: string } = {}): string {
    return checkbox({
        'data-ui': "toggleTodo",
        checked: args.checked,
        class: args.class,

    });
}

export function htmlEditTodo(args: Record<string, unknown> = {}): string {
    return renderEditTodo(args as never);
}

export function htmlTodoItem(args: { value?: string; checked?: boolean; item?: Record<string, unknown>; class?: string; label?: string } = {}): string {
    return custom({
        'data-ui': "todoItem",
        item: args.item,
        class: args.class,
        label: args.label,

    });
}

export function htmlDeleteTodo(args: { value?: string; checked?: boolean; item?: Record<string, unknown>; class?: string; label?: string } = {}): string {
    return button({
        'data-ui': "deleteTodo",
        label: args.label ?? "deleteTodo",
        class: args.class,

    });
}

export function htmlItemsLeft(args: { value?: string; checked?: boolean; item?: Record<string, unknown>; class?: string; label?: string } = {}): string {
    return custom({
        'data-ui': "itemsLeft",
        item: args.item,
        class: args.class,
        label: args.label,

    });
}

export function htmlFilters(args: Record<string, unknown> = {}): string {
    return renderFilters(args as never);
}

export function htmlClearDone(args: { value?: string; checked?: boolean; item?: Record<string, unknown>; class?: string; label?: string } = {}): string {
    return button({
        'data-ui': "clearDone",
        label: args.label ?? "clearDone",
        class: args.class,

    });
}
