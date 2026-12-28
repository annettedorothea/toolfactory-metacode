import { newTodoAdminAssignee } from '../controls/newTodoAdmin.assignee.js';
import { newTodoAdminDescription } from '../controls/newTodoAdmin.description.js';
import { newTodoAdminDueDate } from '../controls/newTodoAdmin.dueDate.js';
import { escapeAttr } from '../escape.js';

export function renderNewTodoAdmin(
    args: {
        description?: string;
        dueDate?: string;
        assignee?: string;
        item?: Record<string, unknown>;
        views?: Record<string, Record<string, unknown>>;
    } = {}
): string {
    const userNames = (args.views?.todoView?.userNames as string[] | undefined) ?? [];
    return `<form data-ui="newTodoAdmin" class="new-row" autocomplete="off">
      ${newTodoAdminDescription({ value: args.description })}
      ${newTodoAdminAssignee({ value: args.assignee })}
      <datalist id="assigneeSuggestions">
        ${userNames.map((name) => `<option value="${escapeAttr(name)}"></option>`).join('')}
      </datalist>
      ${newTodoAdminDueDate({ value: args.dueDate })}
      <button type="submit" class="submit-hidden">Add</button>
    </form>`;
}
