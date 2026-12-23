import { textField } from '../widgets/textField.js';

export function newTodoAssignee(args: { value?: string } = {}): string {
    return textField({
        'data-ui': 'newTodo.assignee',
        value: args.value,
        class: 'assignee',
        id: 'newTodoAssignee',
        placeholder: 'Assignee',
        list: 'assigneeSuggestions',
        'aria-label': 'Assignee'
    });
}
