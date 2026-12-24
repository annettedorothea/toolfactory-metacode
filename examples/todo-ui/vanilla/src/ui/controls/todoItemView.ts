import { escapeAttr, openTag } from '../widgets/attrs.js';

function dueDayKey(dueDate: string): string {
    return dueDate.length >= 10 ? dueDate.slice(0, 10) : dueDate;
}

export function todoItemView(
    args: {
        item?: Record<string, unknown>;
        views?: Record<string, Record<string, unknown>>;
    } = {}
): string {
    const item = args.item ?? {};
    const created = String(item.createdDateTime ?? '');
    const createdMeta = `<span class="created-meta">${escapeAttr(
        created.length >= 10 ? created.slice(0, 10) : created
    )}</span>`;
    const assignee =
        item.assignee != null && String(item.assignee).length > 0
            ? `<span class="assignee-chip">${escapeAttr(String(item.assignee))}</span>`
            : '';
    const due =
        item.dueDate != null && String(item.dueDate).length > 0
            ? `<span class="due-chip due-${escapeAttr(String(item.dueStatus ?? ''))}">${escapeAttr(
                  dueDayKey(String(item.dueDate))
              )}</span>`
            : '';
    const parts = [escapeAttr(String(item.description ?? '')), createdMeta, assignee, due].filter(
        (part) => part.length > 0
    );
    return `${openTag('div', {
        'data-ui': 'todoItemView',
        class: 'todo-item-view'
    })}>${parts.join('&nbsp;')}</div>`;
}
