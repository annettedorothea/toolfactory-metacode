import { textField, datePicker } from '../../widgets/index.js';

export function descriptionSlot(attrs: {
    value?: string;
    class?: string;
    id?: string;
    placeholder?: string;
    autofocus?: boolean;
    list?: string;
    'aria-label'?: string;
} = {}): string {
    return textField({ 'data-ui': "newTodo.description", ...attrs });
}

export function dueDateSlot(attrs: {
    value?: string;
    class?: string;
    id?: string;
    'aria-label'?: string;
} = {}): string {
    return datePicker({ 'data-ui': "newTodo.dueDate", ...attrs });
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
    return textField({ 'data-ui': "newTodo.assignee", ...attrs });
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
    return `<button type="submit" data-widget="button"${cls}>${label}</button>`;
}
