import { newTodoDescription } from '../../controls/newTodo.description.js';
import { newTodoDueDate } from '../../controls/newTodo.dueDate.js';
import { newTodoAssignee } from '../../controls/newTodo.assignee.js';

export function descriptionSlot(attrs: {
    value?: string;
    class?: string;
    id?: string;
    placeholder?: string;
    autofocus?: boolean;
    list?: string;
    'aria-label'?: string;
} = {}): string {
    return newTodoDescription(attrs);
}

export function dueDateSlot(attrs: {
    value?: string;
    class?: string;
    id?: string;
    'aria-label'?: string;
} = {}): string {
    return newTodoDueDate(attrs);
}

export function assigneeSlot(attrs: {
    value?: string;
    class?: string;
    id?: string;
    placeholder?: string;
    autofocus?: boolean;
    list?: string;
    'aria-label'?: string;
} = {}): string {
    return newTodoAssignee(attrs);
}

function escapeAttr(value: string): string {
    return value
        .replaceAll('&', '&amp;')
        .replaceAll('<', '&lt;')
        .replaceAll('>', '&gt;')
        .replaceAll('"', '&quot;');
}

export function submitSlot(attrs: { label?: string; class?: string } = {}): string {
    const label = escapeAttr(attrs.label ?? "newTodo");
    const cls = attrs.class ? ` class="${escapeAttr(attrs.class)}"` : '';
    return `<button type="submit"${cls}>${label}</button>`;
}
