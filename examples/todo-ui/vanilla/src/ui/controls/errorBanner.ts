import { escapeAttr, openTag } from '../widgets/attrs.js';

export function errorBanner(
    args: {
        label?: string;
        class?: string;
        views?: Record<string, Record<string, unknown>>;
    } = {}
): string {
    return `${openTag('p', {
        'data-ui': 'errorBanner',
        class: args.class ?? 'banner-error'
    })}>${escapeAttr(args.label ?? '')}</p>`;
}
