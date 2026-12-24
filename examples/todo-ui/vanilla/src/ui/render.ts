import { escapeHtml } from './escape.js';
import { editedCategory } from './controls/editedCategory.js';
import { categoryItem } from './controls/categoryItem.js';
import { deleteCategory } from './controls/deleteCategory.js';
import { categoryBrowse } from './controls/categoryBrowse.js';
import { toggleAll } from './controls/toggleAll.js';
import { toggleTodo } from './controls/toggleTodo.js';
import { todoItem } from './controls/todoItem.js';
import { todoItemView } from './controls/todoItemView.js';
import { deleteTodo } from './controls/deleteTodo.js';
import { itemsLeft } from './controls/itemsLeft.js';
import { clearDone } from './controls/clearDone.js';
import { loadingBadge } from './controls/loadingBadge.js';
import { errorBanner } from './controls/errorBanner.js';
import { login } from './controls/login.js';
import { logout } from './controls/logout.js';
import { sessionLabel } from './controls/sessionLabel.js';
import { renderNewCategory } from './forms/newCategory.js';
import { renderNewTodo } from './forms/newTodo.js';
import { renderNewTodoAdmin } from './forms/newTodoAdmin.js';
import { renderEditTodo } from './forms/editTodo.js';
import { renderFilters } from './forms/filters.js';

export type AppViews = {
    routeView: Record<string, unknown>;
    shellView: Record<string, unknown>;
    categoryView: Record<string, unknown>;
    todoView: Record<string, unknown>;
};

function categoryList(views: AppViews): string {
    const categories = (views.categoryView.categories as Array<Record<string, unknown>>) ?? [];
    const editingId = views.categoryView.editingCategoryId;
    const editedName = String(views.categoryView.editedCategoryName ?? '');
    const canManage = Boolean(views.categoryView.canManageCategories);
    const rows = categories
        .map((category) => {
            const id = escapeHtml(String(category.categoryId ?? ''));
            const body = canManage
                ? editingId === category.categoryId
                    ? editedCategory({ value: editedName })
                    : `${categoryItem({ item: category, views })}${deleteCategory()}`
                : categoryBrowse({ item: category, views });
            return `<li data-list-item="category" data-item-category-id="${id}">${body}</li>`;
        })
        .join('');
    return `<ul data-list="category">${rows}</ul>`;
}

function todoList(views: AppViews): string {
    const todos = (views.todoView.visibleTodos as Array<Record<string, unknown>>) ?? [];
    const editingId = views.todoView.editingId;
    const rows = todos
        .map((todo) => {
            const id = escapeHtml(String(todo.id ?? ''));
            const done = escapeHtml(String(todo.done ?? ''));
            const canMutate = Boolean(todo.canMutate);
            const editing = editingId === todo.id;
            const body = `${canMutate ? toggleTodo({ checked: Boolean(todo.done) }) : ''}${
                editing
                    ? renderEditTodo({
                          description: String(views.todoView.editedDescription ?? ''),
                          dueDate: String(views.todoView.editedDueDate ?? ''),
                          item: todo
                      })
                    : canMutate
                      ? todoItem({ item: todo })
                      : todoItemView({ item: todo })
            }${canMutate ? deleteTodo() : ''}`;
            return `<li data-list-item="todo" data-item-id="${id}" data-item-done="${done}">${body}</li>`;
        })
        .join('');
    return `<ul data-list="todo">${rows}</ul>`;
}

export function renderApp(views: AppViews): string {
    const loading = Boolean(views.shellView.loading);
    const loggedIn = views.shellView.loggedIn === true;
    const categoryName = String(views.routeView.categoryName ?? '');
    const error = views.shellView.error as { message?: unknown } | undefined;
    const canCreateOwn = Boolean(views.todoView.canCreateOwn);
    const canAssignOthers = Boolean(views.todoView.canAssignOthers);
    const canManageCategories = Boolean(views.categoryView.canManageCategories);
    return `
      <div class="shell" aria-busy="${loading ? 'true' : 'false'}">
        <p class="brand">
          todos
          <span class="client-badge">vanilla</span>
          ${loading ? loadingBadge({ views }) : ''}
        </p>
        <p class="session">
          ${
              loggedIn
                  ? `${sessionLabel({ label: String(views.shellView.sessionLabel ?? ''), views })}${logout({ views })}`
                  : login({ views })
          }
        </p>
        ${error ? errorBanner({ views, label: String(error.message ?? '') }) : ''}
        <p class="lede">
          MetaCode client — mini-store holds state, vanilla JS renders and fires commands.
        </p>
        <div class="layout${loading ? ' is-loading' : ''}">
          <aside class="sidebar">
            <p class="sidebar-title">Categories</p>
            ${categoryList(views)}
            ${
                canManageCategories
                    ? renderNewCategory({ name: String(views.categoryView.categoryDraft ?? '') })
                    : ''
            }
          </aside>
          <section class="todoapp">
            <header class="header">
              <h1>todos</h1>
              ${loggedIn ? toggleAll({ checked: Boolean(views.todoView.allDone) }) : ''}
              ${
                  canCreateOwn
                      ? renderNewTodo({
                            description: String(views.todoView.draft ?? ''),
                            dueDate: String(views.todoView.draftDueDate ?? ''),
                            views
                        })
                      : ''
              }
              ${
                  canAssignOthers
                      ? renderNewTodoAdmin({
                            description: String(views.todoView.draft ?? ''),
                            dueDate: String(views.todoView.draftDueDate ?? ''),
                            assignee: String(views.todoView.draftAssignee ?? ''),
                            views
                        })
                      : ''
              }
            </header>
            <section class="main">
              ${todoList(views)}
            </section>
            <footer class="footer">
              ${itemsLeft({ label: String(views.todoView.itemsLeftLabel ?? '') })}
              ${renderFilters({ views })}
              ${loggedIn ? clearDone() : ''}
            </footer>
          </section>
        </div>
        <p class="info">
          Category <code>${escapeHtml(categoryName || '…')}</code> · API via MetaCode todo server
        </p>
      </div>
    `;
}
