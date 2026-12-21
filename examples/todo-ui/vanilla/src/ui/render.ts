import type { Category } from '../generated/categories/categoriesTypes.js';
import type { TodoItem } from '../generated/todos/todosTypes.js';
import { escapeAttr, escapeHtml } from './escape.js';

export type RouteView = {
    categoryId: string;
    categoryName: string;
    filter: string;
    loading: boolean;
};

export type CategoryView = {
    categoryId: string;
    categories: Category[];
    categoryDraft: string;
    editingCategoryId: string;
    editedCategoryName: string;
};

export type TodoView = {
    draft: string;
    draftDueDate: string;
    draftAssignee: string;
    editingId: string;
    editedDescription: string;
    editedDueDate: string;
    visibleTodos: TodoItem[];
    userNames: string[];
    itemsLeftLabel: string;
    allDone: boolean;
};

export type AppViews = {
    route: RouteView;
    categories: CategoryView;
    todos: TodoView;
};

function dueDayKey(dueDate: string): string {
    return dueDate.length >= 10 ? dueDate.slice(0, 10) : dueDate;
}

function renderCategory(category: Category, view: CategoryView): string {
    const selected = category.categoryId === view.categoryId ? ' selected' : '';
    const editing = view.editingCategoryId === category.categoryId;
    const editingClass = editing ? ' editing' : '';
    if (editing) {
        return `
          <li class="${selected.trim()}${editingClass}">
            <input
              class="category-edit"
              data-action="edited-category-input"
              data-category-id="${escapeAttr(category.categoryId)}"
              value="${escapeAttr(view.editedCategoryName)}"
            />
          </li>
        `;
    }
    return `
      <li class="${selected.trim()}${editingClass}">
        <button
          type="button"
          class="category-link"
          data-action="select-category"
          data-category-id="${escapeAttr(category.categoryId)}"
          data-category-name="${escapeAttr(category.name)}"
        >${escapeHtml(category.name)}</button>
        <button
          type="button"
          class="category-delete"
          aria-label="Delete category"
          data-action="delete-category"
          data-category-id="${escapeAttr(category.categoryId)}"
        >×</button>
      </li>
    `;
}

function renderTodo(todo: TodoItem, view: TodoView): string {
    const editing = view.editingId === todo.id;
    const classes = [
        todo.done ? 'completed' : '',
        editing ? 'editing' : '',
        `due-${todo.dueStatus}`
    ]
        .filter(Boolean)
        .join(' ');
    const createdMeta = `<span class="created-meta">${escapeHtml(
        todo.createdDateTime.length >= 10 ? todo.createdDateTime.slice(0, 10) : todo.createdDateTime
    )}</span>`;
    const assigneeChip =
        todo.assignee != null && todo.assignee.length > 0
            ? `<span class="assignee-chip">${escapeHtml(todo.assignee)}</span>`
            : '';
    const dueChip =
        todo.dueDate != null && todo.dueDate.length > 0
            ? `<span class="due-chip due-${escapeAttr(todo.dueStatus)}">${escapeHtml(dueDayKey(todo.dueDate))}</span>`
            : '';
    const editRow = editing
        ? `
          <div class="edit-row">
            <input
              class="edit"
              id="editedTodo_${escapeAttr(todo.id)}"
              data-action="edited-todo-input"
              data-todo-id="${escapeAttr(todo.id)}"
              value="${escapeAttr(view.editedDescription)}"
            />
            <input
              class="due-date"
              type="date"
              data-action="edited-todo-due"
              data-todo-id="${escapeAttr(todo.id)}"
              value="${escapeAttr(view.editedDueDate)}"
              aria-label="Due date"
            />
          </div>
        `
        : '';
    return `
      <li id="${escapeAttr(todo.id)}" class="${classes}">
        <div class="view" id="${escapeAttr(todo.id)}">
          <input
            class="toggle"
            type="checkbox"
            id="checkbox_${escapeAttr(todo.id)}"
            data-action="toggle-todo"
            data-todo-id="${escapeAttr(todo.id)}"
            ${todo.done ? 'checked' : ''}
          />
          <label
            id="edit_${escapeAttr(todo.id)}"
            data-action="edit-todo"
            data-todo-id="${escapeAttr(todo.id)}"
          >${escapeHtml(todo.description)}${createdMeta}${assigneeChip}${dueChip}</label>
          <button
            class="destroy"
            id="delete_${escapeAttr(todo.id)}"
            type="button"
            aria-label="Delete"
            data-action="delete-todo"
            data-todo-id="${escapeAttr(todo.id)}"
          >×</button>
        </div>
        ${editRow}
      </li>
    `;
}

export function renderApp(views: AppViews): string {
    const { route, categories, todos } = views;
    const loading = route.loading;
    const filter = route.filter;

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
            <ul class="category-list">
              ${categories.categories.map((c) => renderCategory(c, categories)).join('')}
            </ul>
            <input
              id="newCategoryInput"
              class="new-category"
              placeholder="New category"
              data-action="category-draft"
              value="${escapeAttr(categories.categoryDraft)}"
            />
          </aside>

          <section class="todoapp">
            <header class="header">
              <h1>todos</h1>
              <input
                class="toggle-all"
                type="checkbox"
                ${todos.allDone ? 'checked' : ''}
                aria-label="Mark all as complete"
                data-action="toggle-all"
              />
              <div class="new-row">
                <input
                  id="newTodoInput"
                  class="new-todo"
                  placeholder="What needs to be done?"
                  autofocus
                  data-action="draft"
                  value="${escapeAttr(todos.draft)}"
                />
                <input
                  id="newTodoAssignee"
                  class="assignee"
                  list="assigneeSuggestions"
                  placeholder="Assignee"
                  data-action="draft-assignee"
                  value="${escapeAttr(todos.draftAssignee)}"
                  aria-label="Assignee"
                />
                <datalist id="assigneeSuggestions">
                  ${todos.userNames.map((name) => `<option value="${escapeAttr(name)}"></option>`).join('')}
                </datalist>
                <input
                  id="newTodoDueDate"
                  class="due-date"
                  type="date"
                  data-action="draft-due"
                  value="${escapeAttr(todos.draftDueDate)}"
                  aria-label="Due date"
                />
              </div>
            </header>

            <section class="main">
              <ul class="todo-list">
                ${todos.visibleTodos.map((t) => renderTodo(t, todos)).join('')}
              </ul>
            </section>

            <footer class="footer">
              <span class="todo-count">${escapeHtml(todos.itemsLeftLabel)}</span>
              <ul class="filters">
                <li><a href="#" class="${filter === 'all' ? 'selected' : ''}" data-action="filter" data-filter="all">All</a></li>
                <li><a href="#" class="${filter === 'open' ? 'selected' : ''}" data-action="filter" data-filter="open">Active</a></li>
                <li><a href="#" class="${filter === 'done' ? 'selected' : ''}" data-action="filter" data-filter="done">Completed</a></li>
              </ul>
              <button class="clear-completed" type="button" data-action="clear-done">
                Clear completed
              </button>
            </footer>
          </section>
        </div>

        <p class="info">
          Category <code>${escapeHtml(route.categoryName || '…')}</code> · API via MetaCode todo server
        </p>
      </div>
    `;
}
