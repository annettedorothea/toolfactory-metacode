import * as slots from '../generated/forms/editTodoSlots.js';
import { escapeAttr } from '../escape.js';

export function renderEditTodo(
    args: {
        description?: string;
        dueDate?: string;
        item?: Record<string, unknown>;
    } = {}
): string {
    const todoId = args.item?.id != null ? String(args.item.id) : '';
    const param = todoId.length > 0 ? ` data-param-todo-id="${escapeAttr(todoId)}"` : '';
    return `<form data-ui="editTodo" class="edit-row"${param}>
      ${slots.descriptionSlot({ value: args.description })}
      ${slots.dueDateSlot({ value: args.dueDate })}
      ${slots.submitSlot({ label: 'Save', class: 'submit-hidden' })}
    </form>`;
}
