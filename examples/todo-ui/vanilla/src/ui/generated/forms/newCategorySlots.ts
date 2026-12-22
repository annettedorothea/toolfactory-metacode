import { textField } from '../../widgets/index.js';

export function nameSlot(attrs: {
    value?: string;
    class?: string;
    id?: string;
    placeholder?: string;
    autofocus?: boolean;
    list?: string;
    'aria-label'?: string;
} = {}): string {
    return textField({ 'data-ui': "newCategory.name", ...attrs });
}

function escapeAttr(value: string): string {
    return value
        .replaceAll('&', '&amp;')
        .replaceAll('<', '&lt;')
        .replaceAll('>', '&gt;')
        .replaceAll('"', '&quot;');
}

export function submitSlot(attrs: { label?: string; class?: string } = {}): string {
    const label = escapeAttr(attrs.label ?? "newCategory");
    const cls = attrs.class ? ` class="${escapeAttr(attrs.class)}"` : '';
    return `<button type="submit" data-widget="button"${cls}>${label}</button>`;
}
