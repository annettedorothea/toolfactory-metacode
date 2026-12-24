import { editedCategory } from '../controls/editedCategory.js';
import { categoryItem } from '../controls/categoryItem.js';
import { deleteCategory } from '../controls/deleteCategory.js';
import { categoryBrowse } from '../controls/categoryBrowse.js';
import { renderNewCategory } from '../forms/newCategory.js';
import { loadingBadge } from '../controls/loadingBadge.js';
import { errorBanner } from '../controls/errorBanner.js';
import { login } from '../controls/login.js';
import { sessionLabel } from '../controls/sessionLabel.js';
import { logout } from '../controls/logout.js';
import { renderFilters } from '../forms/filters.js';
import { renderNewTodo } from '../forms/newTodo.js';
import { renderNewTodoAdmin } from '../forms/newTodoAdmin.js';
import { toggleAll } from '../controls/toggleAll.js';
import { toggleTodo } from '../controls/toggleTodo.js';
import { renderEditTodo } from '../forms/editTodo.js';
import { todoItem } from '../controls/todoItem.js';
import { todoItemView } from '../controls/todoItemView.js';
import { deleteTodo } from '../controls/deleteTodo.js';
import { itemsLeft } from '../controls/itemsLeft.js';
import { clearDone } from '../controls/clearDone.js';

function escapeAttr(value: string): string {
    return value
        .replaceAll('&', '&amp;')
        .replaceAll('<', '&lt;')
        .replaceAll('>', '&gt;')
        .replaceAll('"', '&quot;');
}

export type UiViews = {
    categoryView: Record<string, unknown>;
    routeView: Record<string, unknown>;
    shellView: Record<string, unknown>;
    todoView: Record<string, unknown>;
};

export const uiCatalogs = ["categories", "commons", "todos"] as const;

export function renderUiCatalog(catalog: string, views: UiViews): string {
    let body = '';
    switch (catalog) {
        case "categories":
            body = `      <ul data-list="category">${((views.categoryView.categories as Array<Record<string, unknown>>) ?? []).map((category) => `<li data-list-item="category" data-item-category-id="${escapeAttr(String(category.categoryId ?? ''))}">
      ${(Boolean(views.categoryView.canManageCategories)) ? `
      ${(views.categoryView.editingCategoryId === category.categoryId) ? `
      ${editedCategory({ views, value: String(views.categoryView.editedCategoryName ?? ''), item: category })}
      ` : ''}
      ${(views.categoryView.editingCategoryId !== category.categoryId) ? `
      ${categoryItem({ views, item: category })}
      ${deleteCategory({ views, item: category })}
      ` : ''}
      ` : ''}
      ${(views.categoryView.canManageCategories === false) ? `
      ${categoryBrowse({ views, item: category })}
      ` : ''}
      </li>`).join('')}</ul>
      <hr>
      ${(Boolean(views.categoryView.canManageCategories)) ? `
      ${renderNewCategory({ views, name: String(views.categoryView.categoryDraft ?? '') })}
      ` : ''}
      <hr>`;
            break;
        case "commons":
            body = `      ${(Boolean(views.shellView.loading)) ? `
      ${loadingBadge({ views })}
      ` : ''}
      <hr>
      ${(Boolean(views.shellView.error)) ? `
      ${errorBanner({ views, label: String((views.shellView.error as Record<string, unknown> | null | undefined)?.message ?? '') })}
      ` : ''}
      <hr>
      ${(views.shellView.loggedIn === false) ? `
      ${login({ views })}
      ` : ''}
      <hr>
      ${(views.shellView.loggedIn === true) ? `
      ${sessionLabel({ views, label: String(views.shellView.sessionLabel ?? '') })}
      ${logout({ views })}
      ` : ''}
      <hr>
      ${renderFilters({ views })}
      <hr>`;
            break;
        case "todos":
            body = `      ${(Boolean(views.todoView.canCreateOwn)) ? `
      ${renderNewTodo({ views, description: String(views.todoView.draft ?? ''), dueDate: String(views.todoView.draftDueDate ?? '') })}
      ` : ''}
      <hr>
      ${(Boolean(views.todoView.canAssignOthers)) ? `
      ${renderNewTodoAdmin({ views, description: String(views.todoView.draft ?? ''), dueDate: String(views.todoView.draftDueDate ?? ''), assignee: String(views.todoView.draftAssignee ?? '') })}
      ` : ''}
      <hr>
      ${(Boolean(views.todoView.loggedIn)) ? `
      ${toggleAll({ views, checked: Boolean(views.todoView.allDone) })}
      ` : ''}
      <hr>
      <ul data-list="todo">${((views.todoView.visibleTodos as Array<Record<string, unknown>>) ?? []).map((todo) => `<li data-list-item="todo" data-item-id="${escapeAttr(String(todo.id ?? ''))}" data-item-done="${escapeAttr(String(todo.done ?? ''))}" data-item-can-mutate="${escapeAttr(String(todo.canMutate ?? ''))}">
      ${(Boolean(todo.canMutate)) ? `
      ${toggleTodo({ views, checked: Boolean(todo.done), item: todo })}
      ` : ''}
      ${(views.todoView.editingId === todo.id) ? `
      ${renderEditTodo({ views, description: String(views.todoView.editedDescription ?? ''), dueDate: String(views.todoView.editedDueDate ?? ''), item: todo })}
      ` : ''}
      ${(views.todoView.editingId !== todo.id) ? `
      ${(Boolean(todo.canMutate)) ? `
      ${todoItem({ views, item: todo })}
      ` : ''}
      ${(todo.canMutate === false) ? `
      ${todoItemView({ views, item: todo })}
      ` : ''}
      ` : ''}
      ${(Boolean(todo.canMutate)) ? `
      ${deleteTodo({ views, item: todo })}
      ` : ''}
      </li>`).join('')}</ul>
      <hr>
      ${itemsLeft({ views, label: String(views.todoView.itemsLeftLabel ?? '') })}
      <hr>
      ${(Boolean(views.todoView.loggedIn)) ? `
      ${clearDone({ views })}
      ` : ''}
      <hr>`;
            break;
        default:
            return renderUiCatalog("categories", views);
    }
    return `<div data-ui-view>${body}</div>`;
}

export function renderUiView(views: UiViews): string {
    return renderUiCatalog("categories", views);
}
