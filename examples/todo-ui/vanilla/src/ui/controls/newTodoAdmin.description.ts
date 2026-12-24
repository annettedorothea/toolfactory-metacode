import { textField } from '../widgets/textField.js';

export function newTodoAdminDescription(args: { value?: string } = {}): string {
    return textField({
        'data-ui': 'newTodoAdmin.description',
        value: args.value,
        class: 'new-todo',
        id: 'newTodoInput',
        placeholder: 'What needs to be done?',
        autofocus: true
    });
}
