import * as slots from '../generated/forms/newTodoSlots.js';
import { escapeAttr } from '../escape.js';

export function renderNewTodo(
    args: {
        description?: string;
        dueDate?: string;
        assignee?: string;
        userNames?: string[];
    } = {}
): string {
    const userNames = args.userNames ?? [];
    return `<form data-ui="newTodo" class="new-row">
      ${slots.descriptionSlot({
          value: args.description,
          class: 'new-todo',
          id: 'newTodoInput',
          placeholder: 'What needs to be done?',
          autofocus: true
      })}
      ${slots.assigneeSlot({
          value: args.assignee,
          class: 'assignee',
          id: 'newTodoAssignee',
          placeholder: 'Assignee',
          list: 'assigneeSuggestions',
          'aria-label': 'Assignee'
      })}
      <datalist id="assigneeSuggestions">
        ${userNames.map((name) => `<option value="${escapeAttr(name)}"></option>`).join('')}
      </datalist>
      ${slots.dueDateSlot({
          value: args.dueDate,
          class: 'due-date',
          id: 'newTodoDueDate',
          'aria-label': 'Due date'
      })}
      ${slots.submitSlot({ label: 'Add', class: 'submit-hidden' })}
    </form>`;
}
