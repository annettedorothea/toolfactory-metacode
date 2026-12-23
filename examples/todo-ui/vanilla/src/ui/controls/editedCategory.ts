import { textField } from '../widgets/textField.js';

export function editedCategory(
    args: {
        value?: string;
        class?: string;
        item?: Record<string, unknown>;
        views?: Record<string, Record<string, unknown>>;
    } = {}
): string {
    return textField({
        'data-ui': 'editedCategory',
        value: args.value,
        class: args.class ?? 'category-edit'
    });
}
