import { openTag } from './attrs.js';

export type DatePickerAttrs = {
    'data-ui': string;
    value?: string;
    class?: string;
    id?: string;
    'aria-label'?: string;
    [key: `data-param-${string}`]: string | undefined;
};

export function datePicker(attrs: DatePickerAttrs): string {
    const value = attrs.value && attrs.value.length >= 10 ? attrs.value.slice(0, 10) : attrs.value;
    return `${openTag('input', { type: 'date', ...attrs, value, 'data-widget': 'datePicker' })} />`;
}
