import { newTodoDescription } from '../controls/newTodo.description.js';
import { newTodoAssignee } from '../controls/newTodo.assignee.js';
import { newTodoDueDate } from '../controls/newTodo.dueDate.js';
import { escapeAttr } from '../escape.js';

export function renderNewTodo(
    args: {
        description?: string;
        dueDate?: string;
        assignee?: string;
        views?: Record<string, Record<string, unknown>>;
    } = {}
): string {
    const userNames = (args.views?.todoView?.userNames as string[] | undefined) ?? [];
    return `<form data-ui="newTodo" class="new-row">
      ${newTodoDescription({ value: args.description })}
      ${newTodoAssignee({ value: args.assignee })}
      <datalist id="assigneeSuggestions">
        ${userNames.map((name) => `<option value="${escapeAttr(name)}"></option>`).join('')}
      </datalist>
      ${newTodoDueDate({ value: args.dueDate })}
      <button type="submit" class="submit-hidden">Add</button>
    </form>`;
}
