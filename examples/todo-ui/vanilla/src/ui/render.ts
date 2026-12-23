import { escapeHtml } from './escape.js';
import { editedCategory } from './controls/editedCategory.js';
import { categoryItem } from './controls/categoryItem.js';
import { deleteCategory } from './controls/deleteCategory.js';
import { toggleAll } from './controls/toggleAll.js';
import { toggleTodo } from './controls/toggleTodo.js';
import { todoItem } from './controls/todoItem.js';
import { deleteTodo } from './controls/deleteTodo.js';
import { itemsLeft } from './controls/itemsLeft.js';
import { clearDone } from './controls/clearDone.js';
import { renderNewCategory } from './forms/newCategory.js';
import { renderNewTodo } from './forms/newTodo.js';
import { renderEditTodo } from './forms/editTodo.js';
import { renderFilters } from './forms/filters.js';

export type AppViews = {
    route: Record<string, unknown>;
    categories: Record<string, unknown>;
    todos: Record<string, unknown>;
};

type ViewBag = {
    routeView: Record<string, unknown>;
    categoryView: Record<string, unknown>;
    todoView: Record<string, unknown>;
};

function viewBag(views: AppViews): ViewBag {
    return {
        routeView: views.route,
        categoryView: views.categories,
        todoView: views.todos
    };
}

function categoryList(views: AppViews, bag: ViewBag): string {
    const categories = (views.categories.categories as Array<Record<string, unknown>>) ?? [];
    const editingId = views.categories.editingCategoryId;
    const editedName = String(views.categories.editedCategoryName ?? '');
    const rows = categories
        .map((category) => {
            const id = escapeHtml(String(category.categoryId ?? ''));
            const body =
                editingId === category.categoryId
                    ? editedCategory({ value: editedName })
                    : `${categoryItem({ item: category, views: bag })}${deleteCategory()}`;
            return `<li data-list-item="category" data-item-category-id="${id}">${body}</li>`;
        })
        .join('');
    return `<ul data-list="category">${rows}</ul>`;
}

function todoList(views: AppViews): string {
    const todos = (views.todos.visibleTodos as Array<Record<string, unknown>>) ?? [];
    const editingId = views.todos.editingId;
    const rows = todos
        .map((todo) => {
            const id = escapeHtml(String(todo.id ?? ''));
            const done = escapeHtml(String(todo.done ?? ''));
            const editing = editingId === todo.id;
            const body = `${toggleTodo({ checked: Boolean(todo.done) })}${
                editing
                    ? renderEditTodo({
                          description: String(views.todos.editedDescription ?? ''),
                          dueDate: String(views.todos.editedDueDate ?? ''),
                          item: todo
                      })
                    : todoItem({ item: todo })
            }${deleteTodo()}`;
            return `<li data-list-item="todo" data-item-id="${id}" data-item-done="${done}">${body}</li>`;
        })
        .join('');
    return `<ul data-list="todo">${rows}</ul>`;
}

export function renderApp(views: AppViews): string {
    const bag = viewBag(views);
    const loading = Boolean(views.route.loading);
    const categoryName = String(views.route.categoryName ?? '');
    return `
      <div class="shell" aria-busy="${loading ? 'true' : 'false'}">
        <p class="brand">
          todos
          <span class="client-badge">vanilla</span>
          ${loading ? '<span class="loading-badge">Loading…</span>' : ''}
        </p>
        <p class="lede">
          MetaCode client — mini-store holds state, vanilla JS renders and fires commands.
        </p>
        <div class="layout${loading ? ' is-loading' : ''}">
          <aside class="sidebar">
            <p class="sidebar-title">Categories</p>
            ${categoryList(views, bag)}
            ${renderNewCategory({ name: String(views.categories.categoryDraft ?? '') })}
          </aside>
          <section class="todoapp">
            <header class="header">
              <h1>todos</h1>
              ${toggleAll({ checked: Boolean(views.todos.allDone) })}
              ${renderNewTodo({
                  description: String(views.todos.draft ?? ''),
                  dueDate: String(views.todos.draftDueDate ?? ''),
                  assignee: String(views.todos.draftAssignee ?? ''),
                  views: bag
              })}
            </header>
            <section class="main">
              ${todoList(views)}
            </section>
            <footer class="footer">
              ${itemsLeft({ label: String(views.todos.itemsLeftLabel ?? '') })}
              ${renderFilters({ views: bag })}
              ${clearDone()}
            </footer>
          </section>
        </div>
        <p class="info">
          Category <code>${escapeHtml(categoryName || '…')}</code> · API via MetaCode todo server
        </p>
      </div>
    `;
}
