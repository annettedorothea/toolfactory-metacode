import { escapeAttr, openTag } from './attrs.js';

export type ButtonAttrs = {
    'data-ui': string;
    label?: string;
    class?: string;
    id?: string;
    type?: 'button' | 'submit';
    'aria-label'?: string;
    [key: `data-param-${string}`]: string | undefined;
};

export function button(attrs: ButtonAttrs): string {
    const ui = attrs['data-ui'];
    let label = attrs.label ?? '';
    let cls = attrs.class;
    if (ui === 'deleteTodo') {
        label = '×';
        cls = cls ?? 'destroy';
    } else if (ui === 'deleteCategory') {
        label = '×';
        cls = cls ?? 'category-delete';
    } else if (ui === 'clearDone') {
        label = 'Clear completed';
        cls = cls ?? 'clear-completed';
    }
    const rest = { ...attrs };
    delete rest.label;
    delete rest.class;
    const type = rest.type ?? 'button';
    delete rest.type;
    return `${openTag('button', { type, class: cls, ...rest, 'data-widget': 'button' })}>${escapeAttr(label)}</button>`;
}
