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
    return `${openTag('input', { type: 'checkbox', ...attrs })} />`;
}
