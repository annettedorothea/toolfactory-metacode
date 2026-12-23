import { escapeAttr, openTag } from '../widgets/attrs.js';

export function itemsLeft(
    args: {
        label?: string;
        class?: string;
        views?: Record<string, Record<string, unknown>>;
    } = {}
): string {
    return `${openTag('span', {
        'data-ui': 'itemsLeft',
        class: args.class ?? 'todo-count'
    })}>${escapeAttr(args.label ?? '')}</span>`;
}
