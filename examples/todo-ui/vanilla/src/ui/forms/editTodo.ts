import { editTodoDescription } from '../controls/editTodo.description.js';
import { editTodoDueDate } from '../controls/editTodo.dueDate.js';
import { escapeAttr } from '../escape.js';

export function renderEditTodo(
    args: {
        description?: string;
        dueDate?: string;
        item?: Record<string, unknown>;
        views?: Record<string, Record<string, unknown>>;
    } = {}
): string {
    const todoId = args.item?.id != null ? String(args.item.id) : '';
    const param = todoId.length > 0 ? ` data-param-todo-id="${escapeAttr(todoId)}"` : '';
    return `<form data-ui="editTodo" class="edit-row"${param}>
      ${editTodoDescription({ value: args.description })}
      ${editTodoDueDate({ value: args.dueDate })}
      <button type="submit" class="submit-hidden">Save</button>
    </form>`;
}
