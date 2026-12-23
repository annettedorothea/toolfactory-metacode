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
    return `<div data-ui-view>
      <ul data-list="category">${((views.categoryView.categories as Array<Record<string, unknown>>) ?? []).map((category) => `<li data-list-item="category" data-item-category-id="${escapeAttr(String(category.categoryId ?? ''))}">
      ${(views.categoryView.editingCategoryId === category.categoryId) ? `
      ${htmlEditedCategory({ views, value: String(views.categoryView.editedCategoryName ?? ''), item: category })}
      ` : ''}
      ${(views.categoryView.editingCategoryId !== category.categoryId) ? `
      ${htmlCategoryItem({ views, item: category })}
      ${htmlDeleteCategory({ views, item: category })}
      ` : ''}
      </li>`).join('')}</ul>
      <hr>
      ${htmlNewCategory({ views, name: String(views.categoryView.categoryDraft ?? '') })}
      <hr>
      ${htmlNewTodo({ views, description: String(views.todoView.draft ?? ''), dueDate: String(views.todoView.draftDueDate ?? ''), assignee: String(views.todoView.draftAssignee ?? '') })}
      <hr>
      ${htmlToggleAll({ views, checked: Boolean(views.todoView.allDone) })}
      <hr>
      <ul data-list="todo">${((views.todoView.visibleTodos as Array<Record<string, unknown>>) ?? []).map((todo) => `<li data-list-item="todo" data-item-id="${escapeAttr(String(todo.id ?? ''))}" data-item-done="${escapeAttr(String(todo.done ?? ''))}">
      ${htmlToggleTodo({ views, checked: Boolean(todo.done), item: todo })}
      ${(views.todoView.editingId === todo.id) ? `
      ${htmlEditTodo({ views, description: String(views.todoView.editedDescription ?? ''), dueDate: String(views.todoView.editedDueDate ?? ''), item: todo })}
      ` : ''}
      ${(views.todoView.editingId !== todo.id) ? `
      ${htmlTodoItem({ views, item: todo })}
      ` : ''}
      ${htmlDeleteTodo({ views, item: todo })}
      </li>`).join('')}</ul>
      <hr>
      ${htmlItemsLeft({ views, label: String(views.todoView.itemsLeftLabel ?? '') })}
      <hr>
      ${htmlFilters({ views })}
      <hr>
      ${htmlClearDone({ views })}
      <hr>
    </div>`;
}
