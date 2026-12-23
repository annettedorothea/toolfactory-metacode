import { button } from '../widgets/button.js';

export function clearDone(
    args: {
        class?: string;
        views?: Record<string, Record<string, unknown>>;
    } = {}
): string {
    return button({
        'data-ui': 'clearDone',
        label: 'Clear completed',
        class: args.class ?? 'clear-completed'
    });
}
