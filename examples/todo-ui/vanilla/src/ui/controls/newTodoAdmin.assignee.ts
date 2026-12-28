import { textField } from '../widgets/textField.js';

export function newTodoAdminAssignee(args: { value?: string } = {}): string {
    return textField({
        'data-ui': 'newTodoAdmin.assignee',
        value: args.value,
        class: 'assignee',
        id: 'newTodoAssignee',
        placeholder: 'Assignee',
        list: 'assigneeSuggestions',
        autocomplete: 'off',
        'aria-label': 'Assignee'
    });
}
