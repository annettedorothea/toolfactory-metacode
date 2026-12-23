import { filtersAll } from '../../controls/filters.all.js';
import { filtersOpen } from '../../controls/filters.open.js';
import { filtersDone } from '../../controls/filters.done.js';

export function allSlot(attrs: {
    label?: string;
    class?: string;
    id?: string;
    type?: 'button' | 'submit';
    'aria-label'?: string;
} = {}): string {
    return filtersAll(attrs);
}

export function openSlot(attrs: {
    label?: string;
    class?: string;
    id?: string;
    type?: 'button' | 'submit';
    'aria-label'?: string;
} = {}): string {
    return filtersOpen(attrs);
}

export function doneSlot(attrs: {
    label?: string;
    class?: string;
    id?: string;
    type?: 'button' | 'submit';
    'aria-label'?: string;
} = {}): string {
    return filtersDone(attrs);
}
