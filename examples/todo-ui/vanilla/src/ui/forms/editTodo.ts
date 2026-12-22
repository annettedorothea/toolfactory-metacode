import * as slots from '../generated/forms/editTodoSlots.js';
import { escapeAttr } from '../escape.js';

export function renderEditTodo(
    args: {
        todoId?: string;
        description?: string;
        dueDate?: string;
    } = {}
): string {
    const param =
        args.todoId != null && args.todoId.length > 0
            ? ` data-param-todo-id="${escapeAttr(String(args.todoId))}"`
            : '';
    return `<form data-ui="editTodo" class="edit-row"${param}>
      ${slots.descriptionSlot({
          value: args.description,
          class: 'edit',
          id: args.todoId ? `editedTodo_${args.todoId}` : 'editedTodo'
      })}
      ${slots.dueDateSlot({
          value: args.dueDate,
          class: 'due-date',
          'aria-label': 'Due date'
      })}
      ${slots.submitSlot({ label: 'Save', class: 'submit-hidden' })}
    </form>`;
}
