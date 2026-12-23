import { textField } from '../widgets/textField.js';

export function newCategoryName(args: { value?: string } = {}): string {
    return textField({
        'data-ui': 'newCategory.name',
        value: args.value,
        class: 'new-category',
        id: 'newCategoryInput',
        placeholder: 'New category'
    });
}
