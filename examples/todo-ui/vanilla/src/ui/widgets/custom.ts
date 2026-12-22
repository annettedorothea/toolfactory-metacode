import { escapeAttr, openTag } from './attrs.js';

export type CustomAttrs = {
    'data-ui': string;
    class?: string;
    id?: string;
    item?: Record<string, unknown>;
    [key: string]: unknown;
};

function dueDayKey(dueDate: string): string {
    return dueDate.length >= 10 ? dueDate.slice(0, 10) : dueDate;
}

export function custom(attrs: CustomAttrs): string {
    const item = attrs.item ?? {};
    if (attrs['data-ui'] === 'todoItem') {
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
        const rest = { ...attrs };
        delete rest.item;
        const parts = [
            escapeAttr(String(item.description ?? '')),
            createdMeta,
            assignee,
            due
        ].filter((part) => part.length > 0);
        return `${openTag('label', {
            ...(rest as Record<string, string | boolean | undefined>),
            'data-widget': 'custom'
        })}>${parts.join('&nbsp;')}</label>`;
    }
    if (attrs['data-ui'] === 'categoryItem') {
        const rest = { ...attrs };
        delete rest.item;
        const label = rest.label;
        delete rest.label;
        const cls = rest.class ?? 'category-link';
        delete rest.class;
        const text = label != null ? String(label) : String(item.name ?? '');
        return `${openTag('div', {
            ...(rest as Record<string, string | boolean | undefined>),
            class: cls,
            'data-widget': 'custom'
        })}>${escapeAttr(text)}</div>`;
    }
    if (attrs['data-ui'] === 'itemsLeft') {
        const rest = { ...attrs };
        delete rest.item;
        const label = rest.label;
        delete rest.label;
        const cls = rest.class ?? 'todo-count';
        delete rest.class;
        return `${openTag('span', {
            ...(rest as Record<string, string | boolean | undefined>),
            class: cls,
            'data-widget': 'custom'
        })}>${escapeAttr(label != null ? String(label) : '')}</span>`;
    }
    const rest = { ...attrs };
    delete rest.item;
    const label = rest.label;
    delete rest.label;
    const text = label != null ? String(label) : String(item.name ?? item.description ?? '');
    return `${openTag('div', {
        ...(rest as Record<string, string | boolean | undefined>),
        'data-widget': 'custom'
    })}>${escapeAttr(text)}</div>`;
}
