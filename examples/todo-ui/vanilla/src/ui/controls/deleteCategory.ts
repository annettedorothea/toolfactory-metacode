import { button } from '../widgets/button.js';

export function deleteCategory(args: { class?: string } = {}): string {
    return button({
        'data-ui': 'deleteCategory',
        label: '×',
        class: args.class ?? 'category-delete'
    });
}
