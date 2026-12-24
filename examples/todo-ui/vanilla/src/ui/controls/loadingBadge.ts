import { openTag } from '../widgets/attrs.js';

export function loadingBadge(
    args: {
        class?: string;
        views?: Record<string, Record<string, unknown>>;
    } = {}
): string {
    return `${openTag('span', {
        'data-ui': 'loadingBadge',
        class: args.class ?? 'loading-badge'
    })}>Loading…</span>`;
}
