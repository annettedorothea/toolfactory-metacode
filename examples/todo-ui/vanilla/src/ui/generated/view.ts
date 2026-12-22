import { htmlEditedCategory, htmlCategoryItem, htmlDeleteCategory, htmlNewCategory, htmlNewTodo, htmlToggleAll, htmlToggleTodo, htmlEditTodo, htmlTodoItem, htmlDeleteTodo, htmlItemsLeft, htmlFilters, htmlClearDone } from './controls.js';

function escapeAttr(value: string): string {
    return value
        .replaceAll('&', '&amp;')
        .replaceAll('<', '&lt;')
        .replaceAll('>', '&gt;')
        .replaceAll('"', '&quot;');
}

export type UiViews = {
    routeView: Record<string, unknown>;
    categoryView: Record<string, unknown>;
    todoView: Record<string, unknown>;
};

export function renderUiView(views: UiViews): string {
    return `<div data-ui-view data-query-routeView-categoryId="${escapeAttr(String(views.routeView.categoryId ?? ''))}" data-query-routeView-categoryName="${escapeAttr(String(views.routeView.categoryName ?? ''))}" data-query-routeView-filter="${escapeAttr(String(views.routeView.filter ?? ''))}" data-query-routeView-loading="${escapeAttr(String(views.routeView.loading ?? ''))}" data-query-categoryView-categoryId="${escapeAttr(String(views.categoryView.categoryId ?? ''))}" data-query-categoryView-categoryDraft="${escapeAttr(String(views.categoryView.categoryDraft ?? ''))}" data-query-categoryView-editingCategoryId="${escapeAttr(String(views.categoryView.editingCategoryId ?? ''))}" data-query-categoryView-editedCategoryName="${escapeAttr(String(views.categoryView.editedCategoryName ?? ''))}" data-query-todoView-categoryId="${escapeAttr(String(views.todoView.categoryId ?? ''))}" data-query-todoView-categoryName="${escapeAttr(String(views.todoView.categoryName ?? ''))}" data-query-todoView-filter="${escapeAttr(String(views.todoView.filter ?? ''))}" data-query-todoView-draft="${escapeAttr(String(views.todoView.draft ?? ''))}" data-query-todoView-draftDueDate="${escapeAttr(String(views.todoView.draftDueDate ?? ''))}" data-query-todoView-draftAssignee="${escapeAttr(String(views.todoView.draftAssignee ?? ''))}" data-query-todoView-editingId="${escapeAttr(String(views.todoView.editingId ?? ''))}" data-query-todoView-editedDescription="${escapeAttr(String(views.todoView.editedDescription ?? ''))}" data-query-todoView-editedDueDate="${escapeAttr(String(views.todoView.editedDueDate ?? ''))}" data-query-todoView-itemsLeftLabel="${escapeAttr(String(views.todoView.itemsLeftLabel ?? ''))}" data-query-todoView-allDone="${escapeAttr(String(views.todoView.allDone ?? ''))}" data-query-todoView-loading="${escapeAttr(String(views.todoView.loading ?? ''))}">
      <ul data-list="category">${((views.categoryView.categories as Array<Record<string, unknown>>) ?? []).map((category) => `<li data-list-item="category" data-item-category-id="${escapeAttr(String(category.categoryId ?? ''))}" data-item-name="${escapeAttr(String(category.name ?? ''))}">
      ${(views.categoryView.editingCategoryId === category.categoryId) ? `
      ${htmlEditedCategory({ value: String(views.categoryView.editedCategoryName ?? ''), item: category })}
      ` : ''}
      ${(views.categoryView.editingCategoryId !== category.categoryId) ? `
      ${htmlCategoryItem({ item: category })}
      ${htmlDeleteCategory({ item: category, label: String(category.name ?? category.description ?? "deleteCategory") })}
      ` : ''}
      </li>`).join('')}</ul>
      ${htmlNewCategory({ name: String(views.categoryView.categoryDraft ?? '') })}
      ${htmlNewTodo({ description: String(views.todoView.draft ?? ''), dueDate: String(views.todoView.draftDueDate ?? ''), assignee: String(views.todoView.draftAssignee ?? ''), userNames: (views.todoView.userNames as string[]) ?? [] })}
      ${htmlToggleAll({ checked: Boolean(views.todoView.allDone) })}
      <ul data-list="todo">${((views.todoView.visibleTodos as Array<Record<string, unknown>>) ?? []).map((todo) => `<li data-list-item="todo" data-item-id="${escapeAttr(String(todo.id ?? ''))}" data-item-description="${escapeAttr(String(todo.description ?? ''))}" data-item-done="${escapeAttr(String(todo.done ?? ''))}" data-item-created-date-time="${escapeAttr(String(todo.createdDateTime ?? ''))}" data-item-due-date="${escapeAttr(String(todo.dueDate ?? ''))}" data-item-assignee="${escapeAttr(String(todo.assignee ?? ''))}" data-item-due-status="${escapeAttr(String(todo.dueStatus ?? ''))}">
      ${htmlToggleTodo({ checked: Boolean(todo.done), item: todo })}
      ${(views.todoView.editingId === todo.id) ? `
      ${htmlEditTodo({ description: String(views.todoView.editedDescription ?? ''), dueDate: String(views.todoView.editedDueDate ?? ''), todoId: String(todo.id ?? ''), categoryId: String(todo.categoryId ?? '') })}
      ` : ''}
      ${(views.todoView.editingId !== todo.id) ? `
      ${htmlTodoItem({ item: todo })}
      ` : ''}
      ${htmlDeleteTodo({ item: todo, label: String(todo.name ?? todo.description ?? "deleteTodo") })}
      </li>`).join('')}</ul>
      ${htmlItemsLeft({ label: String(views.todoView.itemsLeftLabel ?? '') })}
      ${htmlFilters({ filter: String(views.routeView.filter ?? "all") })}
      ${htmlClearDone()}
    </div>`;
}
