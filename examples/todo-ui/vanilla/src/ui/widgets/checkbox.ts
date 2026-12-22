import { openTag } from './attrs.js';

export type CheckboxAttrs = {
    'data-ui': string;
    checked?: boolean;
    class?: string;
    id?: string;
    'aria-label'?: string;
    [key: `data-param-${string}`]: string | undefined;
};

export function checkbox(attrs: CheckboxAttrs): string {
    const ui = attrs['data-ui'];
    const cls =
        attrs.class ??
        (ui === 'toggleAll' ? 'toggle-all' : ui === 'toggleTodo' ? 'toggle' : undefined);
    return `${openTag('input', { type: 'checkbox', ...attrs, class: cls, 'data-widget': 'checkbox' })} />`;
}
