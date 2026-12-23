import { editedCategory } from '../controls/editedCategory.js';
import { categoryItem } from '../controls/categoryItem.js';
import { deleteCategory } from '../controls/deleteCategory.js';
import { renderNewCategory } from '../forms/newCategory.js';
import { renderNewTodo } from '../forms/newTodo.js';
import { toggleAll } from '../controls/toggleAll.js';
import { toggleTodo } from '../controls/toggleTodo.js';
import { renderEditTodo } from '../forms/editTodo.js';
import { todoItem } from '../controls/todoItem.js';
import { deleteTodo } from '../controls/deleteTodo.js';
import { itemsLeft } from '../controls/itemsLeft.js';
import { renderFilters } from '../forms/filters.js';
import { clearDone } from '../controls/clearDone.js';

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
      ${editedCategory({ views, value: String(views.categoryView.editedCategoryName ?? ''), item: category })}
      ` : ''}
      ${(views.categoryView.editingCategoryId !== category.categoryId) ? `
      ${categoryItem({ views, item: category })}
      ${deleteCategory({ views, item: category })}
      ` : ''}
      </li>`).join('')}</ul>
      <hr>
      ${renderNewCategory({ views, name: String(views.categoryView.categoryDraft ?? '') })}
      <hr>
      ${renderNewTodo({ views, description: String(views.todoView.draft ?? ''), dueDate: String(views.todoView.draftDueDate ?? ''), assignee: String(views.todoView.draftAssignee ?? '') })}
      <hr>
      ${toggleAll({ views, checked: Boolean(views.todoView.allDone) })}
      <hr>
      <ul data-list="todo">${((views.todoView.visibleTodos as Array<Record<string, unknown>>) ?? []).map((todo) => `<li data-list-item="todo" data-item-id="${escapeAttr(String(todo.id ?? ''))}" data-item-done="${escapeAttr(String(todo.done ?? ''))}">
      ${toggleTodo({ views, checked: Boolean(todo.done), item: todo })}
      ${(views.todoView.editingId === todo.id) ? `
      ${renderEditTodo({ views, description: String(views.todoView.editedDescription ?? ''), dueDate: String(views.todoView.editedDueDate ?? ''), item: todo })}
      ` : ''}
      ${(views.todoView.editingId !== todo.id) ? `
      ${todoItem({ views, item: todo })}
      ` : ''}
      ${deleteTodo({ views, item: todo })}
      </li>`).join('')}</ul>
      <hr>
      ${itemsLeft({ views, label: String(views.todoView.itemsLeftLabel ?? '') })}
      <hr>
      ${renderFilters({ views })}
      <hr>
      ${clearDone({ views })}
      <hr>
    </div>`;
}
