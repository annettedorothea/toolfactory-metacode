import { datePicker } from '../widgets/datePicker.js';

export function editTodoDueDate(args: { value?: string } = {}): string {
    return datePicker({
        'data-ui': 'editTodo.dueDate',
        value: args.value,
        class: 'due-date',
        'aria-label': 'Due date'
    });
}
