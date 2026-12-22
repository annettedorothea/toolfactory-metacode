import { button } from '../../widgets/index.js';

export function allSlot(attrs: {
    label?: string;
    class?: string;
    id?: string;
    type?: 'button' | 'submit';
    'aria-label'?: string;
} = {}): string {
    return button({ 'data-ui': "filters.all", label: attrs.label ?? "all", ...attrs });
}

export function openSlot(attrs: {
    label?: string;
    class?: string;
    id?: string;
    type?: 'button' | 'submit';
    'aria-label'?: string;
} = {}): string {
    return button({ 'data-ui': "filters.open", label: attrs.label ?? "open", ...attrs });
}

export function doneSlot(attrs: {
    label?: string;
    class?: string;
    id?: string;
    type?: 'button' | 'submit';
    'aria-label'?: string;
} = {}): string {
    return button({ 'data-ui': "filters.done", label: attrs.label ?? "done", ...attrs });
}
