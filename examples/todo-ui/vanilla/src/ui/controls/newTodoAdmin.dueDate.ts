import { datePicker } from '../widgets/datePicker.js';

export function newTodoAdminDueDate(args: { value?: string } = {}): string {
    return datePicker({
        'data-ui': 'newTodoAdmin.dueDate',
        value: args.value,
        class: 'due-date',
        id: 'newTodoDueDate',
        'aria-label': 'Due date'
    });
}
