import { escapeAttr, openTag } from '../widgets/attrs.js';

export function healthOk(
    args: {
        class?: string;
        views?: Record<string, Record<string, unknown>>;
    } = {}
): string {
    return `${openTag('div', {
        'data-ui': 'healthOk',
        class: args.class
    })}>${escapeAttr('ok')}</div>`;
}
