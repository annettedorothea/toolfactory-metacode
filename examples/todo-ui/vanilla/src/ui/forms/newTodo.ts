import * as slots from '../generated/forms/newTodoSlots.js';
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
      ${slots.descriptionSlot({ value: args.description })}
      ${slots.assigneeSlot({ value: args.assignee })}
      <datalist id="assigneeSuggestions">
        ${userNames.map((name) => `<option value="${escapeAttr(name)}"></option>`).join('')}
      </datalist>
      ${slots.dueDateSlot({ value: args.dueDate })}
      ${slots.submitSlot({ label: 'Add', class: 'submit-hidden' })}
    </form>`;
}
