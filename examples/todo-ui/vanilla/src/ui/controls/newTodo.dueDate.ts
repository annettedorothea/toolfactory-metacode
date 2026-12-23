import { datePicker } from '../widgets/datePicker.js';

export function newTodoDueDate(args: { value?: string } = {}): string {
    return datePicker({
        'data-ui': 'newTodo.dueDate',
        value: args.value,
        class: 'due-date',
        id: 'newTodoDueDate',
        'aria-label': 'Due date'
    });
}
