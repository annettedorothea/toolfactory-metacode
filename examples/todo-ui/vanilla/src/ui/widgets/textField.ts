import { openTag } from './attrs.js';

export type TextFieldAttrs = {
    'data-ui': string;
    value?: string;
    class?: string;
    id?: string;
    placeholder?: string;
    autofocus?: boolean;
    list?: string;
    'aria-label'?: string;
    [key: `data-param-${string}`]: string | undefined;
};

export function textField(attrs: TextFieldAttrs): string {
    const cls =
        attrs.class ?? (attrs['data-ui'] === 'editedCategory' ? 'category-edit' : undefined);
    return `${openTag('input', { ...attrs, class: cls, 'data-widget': 'textField' })} />`;
}
