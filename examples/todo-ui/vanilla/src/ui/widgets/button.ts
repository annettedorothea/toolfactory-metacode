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
    const { label = '', type = 'button', ...rest } = attrs;
    return `${openTag('button', { type, ...rest })}>${escapeAttr(String(label))}</button>`;
}
