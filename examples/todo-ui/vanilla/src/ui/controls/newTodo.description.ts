import { textField } from '../widgets/textField.js';

export function newTodoDescription(args: { value?: string } = {}): string {
    return textField({
        'data-ui': 'newTodo.description',
        value: args.value,
        class: 'new-todo',
        id: 'newTodoInput',
        placeholder: 'What needs to be done?',
        autofocus: true
    });
}
