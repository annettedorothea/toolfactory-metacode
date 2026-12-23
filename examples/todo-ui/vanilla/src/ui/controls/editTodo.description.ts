import { textField } from '../widgets/textField.js';

export function editTodoDescription(args: { value?: string } = {}): string {
    return textField({
        'data-ui': 'editTodo.description',
        value: args.value,
        class: 'edit',
        id: 'editedTodo'
    });
}
