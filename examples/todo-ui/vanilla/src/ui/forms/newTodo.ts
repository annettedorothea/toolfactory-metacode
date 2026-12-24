import { newTodoDescription } from '../controls/newTodo.description.js';
import { newTodoDueDate } from '../controls/newTodo.dueDate.js';

export function renderNewTodo(
    args: {
        description?: string;
        dueDate?: string;
        views?: Record<string, Record<string, unknown>>;
    } = {}
): string {
    return `<form data-ui="newTodo" class="new-row">
      ${newTodoDescription({ value: args.description })}
      ${newTodoDueDate({ value: args.dueDate })}
      <button type="submit" class="submit-hidden">Add</button>
    </form>`;
}
