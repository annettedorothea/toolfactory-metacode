import { escapeAttr, openTag } from '../widgets/attrs.js';

export function sessionLabel(
    args: {
        label?: string;
        class?: string;
        views?: Record<string, Record<string, unknown>>;
    } = {}
): string {
    return `${openTag('span', {
        'data-ui': 'sessionLabel',
        class: args.class ?? 'session-label'
    })}>${escapeAttr(args.label ?? '')}</span>`;
}
