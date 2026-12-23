import { editTodoDescription } from '../../controls/editTodo.description.js';
import { editTodoDueDate } from '../../controls/editTodo.dueDate.js';

export function descriptionSlot(attrs: {
    value?: string;
    class?: string;
    id?: string;
    placeholder?: string;
    autofocus?: boolean;
    list?: string;
    'aria-label'?: string;
} = {}): string {
    return editTodoDescription(attrs);
}

export function dueDateSlot(attrs: {
    value?: string;
    class?: string;
    id?: string;
    'aria-label'?: string;
} = {}): string {
    return editTodoDueDate(attrs);
}

function escapeAttr(value: string): string {
    return value
        .replaceAll('&', '&amp;')
        .replaceAll('<', '&lt;')
        .replaceAll('>', '&gt;')
        .replaceAll('"', '&quot;');
}

export function submitSlot(attrs: { label?: string; class?: string } = {}): string {
    const label = escapeAttr(attrs.label ?? "editTodo");
    const cls = attrs.class ? ` class="${escapeAttr(attrs.class)}"` : '';
    return `<button type="submit"${cls}>${label}</button>`;
}
