import { openTag } from './attrs.js';

export type TextFieldAttrs = {
    'data-ui': string;
    value?: string;
    class?: string;
    id?: string;
    placeholder?: string;
    autofocus?: boolean;
    list?: string;
    autocomplete?: string;
    'aria-label'?: string;
    [key: `data-param-${string}`]: string | undefined;
};

export function textField(attrs: TextFieldAttrs): string {
    return `${openTag('input', { ...attrs })} />`;
}
