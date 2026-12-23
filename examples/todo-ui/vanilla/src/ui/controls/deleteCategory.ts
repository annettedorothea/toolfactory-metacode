import { button } from '../widgets/button.js';

export function deleteCategory(
    args: {
        class?: string;
        item?: Record<string, unknown>;
        views?: Record<string, Record<string, unknown>>;
    } = {}
): string {
    return button({
        'data-ui': 'deleteCategory',
        label: '×',
        class: args.class ?? 'category-delete'
    });
}
