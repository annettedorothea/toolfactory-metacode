import { button } from '../widgets/button.js';

export function deleteTodo(
    args: {
        class?: string;
        item?: Record<string, unknown>;
        views?: Record<string, Record<string, unknown>>;
    } = {}
): string {
    return button({
        'data-ui': 'deleteTodo',
        label: '×',
        class: args.class ?? 'destroy'
    });
}
