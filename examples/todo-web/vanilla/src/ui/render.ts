import type { Category } from '../generated/categories/categoriesTypes.js';
import type { TodoItem } from '../generated/todos/todosTypes.js';
import {
    allDone,
    appLoading,
    getState,
    itemsLeftLabel,
    visibleTodos,
    type TodoState
} from '../adapters/todoStore.js';
import { escapeAttr, escapeHtml } from './escape.js';

type DueStatus = 'none' | 'overdue' | 'today' | 'upcoming';

function todayKey(): string {
    const now = new Date();
    const y = now.getFullYear();
    const m = String(now.getMonth() + 1).padStart(2, '0');
    const d = String(now.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
}

function dueDayKey(dueDate: string): string {
    return dueDate.length >= 10 ? dueDate.slice(0, 10) : dueDate;
}

function dueStatus(dueDate: string | undefined, done: boolean): DueStatus {
    if (!dueDate || done) {
        return 'none';
    }
    const due = dueDayKey(dueDate);
    const today = todayKey();
    if (due < today) {
        return 'overdue';
    }
    if (due === today) {
        return 'today';
    }
    return 'upcoming';
}

function renderCategory(category: Category, state: TodoState): string {
    const selected = category.categoryId === state.categoryId ? ' selected' : '';
    const editing = state.editingCategoryId === category.categoryId;
    const editingClass = editing ? ' editing' : '';
    if (editing) {
        return `
          <li class="${selected.trim()}${editingClass}">
            <input
              class="category-edit"
              data-action="edited-category-input"
              data-category-id="${escapeAttr(category.categoryId)}"
              value="${escapeAttr(state.editedCategoryName)}"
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

function renderTodo(todo: TodoItem, state: TodoState): string {
    const editing = state.editingId === todo.id;
    const status = dueStatus(todo.dueDate, todo.done);
    const classes = [todo.done ? 'completed' : '', editing ? 'editing' : '', `due-${status}`]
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
            ? `<span class="due-chip due-${status}">${escapeHtml(dueDayKey(todo.dueDate))}</span>`
            : '';
    const editRow = editing
        ? `
          <div class="edit-row">
            <input
              class="edit"
              id="editedTodo_${escapeAttr(todo.id)}"
              data-action="edited-todo-input"
              data-todo-id="${escapeAttr(todo.id)}"
              value="${escapeAttr(state.editedDescription)}"
            />
            <input
              class="due-date"
              type="date"
              data-action="edited-todo-due"
              data-todo-id="${escapeAttr(todo.id)}"
              value="${escapeAttr(state.editedDueDate)}"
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
            data-description="${escapeAttr(todo.description)}"
            data-due-date="${escapeAttr(todo.dueDate ?? '')}"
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

export function renderApp(): string {
    const state = getState();
    const loading = appLoading();
    const todos = visibleTodos();
    const filter = state.filter;
    const devExecute = import.meta.env.VITE_TODO_FE_DEV_EXECUTE === '1';
    const simulation = import.meta.env.VITE_METACODE_SIMULATION === '1';

    return `
      <div class="shell" aria-busy="${loading ? 'true' : 'false'}">
        <p class="brand">
          todos
          <span class="client-badge">vanilla</span>
          ${devExecute ? '<span class="mode-badge">dev</span>' : ''}
          ${simulation ? '<span class="mode-badge">simulation</span>' : ''}
          ${loading ? '<span class="loading-badge">Loading…</span>' : ''}
        </p>
        ${
            devExecute || simulation
                ? `<p class="mode-hint">${[
                      devExecute
                          ? '<strong>dev</strong> — Vite <code>/dev/execute</code> bridge for MCP <code>todomcp-vanilla-dev</code>'
                          : '',
                      simulation
                          ? '<strong>simulation</strong> — gateway stubs in tool args; MCP <code>todomcp-vanilla-sim</code>'
                          : ''
                  ]
                      .filter(Boolean)
                      .join('; ')}</p>`
                : ''
        }
        <p class="lede">
          MetaCode client — mini-store holds state, vanilla JS renders and fires commands.
        </p>

        <div class="layout${loading ? ' is-loading' : ''}">
          <aside class="sidebar">
            <p class="sidebar-title">Categories</p>
            <ul class="category-list">
              ${state.categories.map((c) => renderCategory(c, state)).join('')}
            </ul>
            <input
              id="newCategoryInput"
              class="new-category"
              placeholder="New category"
              data-action="category-draft"
              value="${escapeAttr(state.categoryDraft)}"
            />
          </aside>

          <section class="todoapp">
            <header class="header">
              <h1>todos</h1>
              <input
                class="toggle-all"
                type="checkbox"
                ${allDone() ? 'checked' : ''}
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
                  value="${escapeAttr(state.draft)}"
                />
                <input
                  id="newTodoAssignee"
                  class="assignee"
                  list="assigneeSuggestions"
                  placeholder="Assignee"
                  data-action="draft-assignee"
                  value="${escapeAttr(state.draftAssignee)}"
                  aria-label="Assignee"
                />
                <datalist id="assigneeSuggestions">
                  ${state.userNames.map((name) => `<option value="${escapeAttr(name)}"></option>`).join('')}
                </datalist>
                <input
                  id="newTodoDueDate"
                  class="due-date"
                  type="date"
                  data-action="draft-due"
                  value="${escapeAttr(state.draftDueDate)}"
                  aria-label="Due date"
                />
              </div>
            </header>

            <section class="main">
              <ul class="todo-list">
                ${todos.map((t) => renderTodo(t, state)).join('')}
              </ul>
            </section>

            <footer class="footer">
              <span class="todo-count">${escapeHtml(itemsLeftLabel())}</span>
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
          Category <code>${escapeHtml(state.categoryName || '…')}</code> · API via MetaCode todo server
        </p>
      </div>
    `;
}
