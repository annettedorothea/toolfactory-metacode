import { escapeHtml } from './escape.js';
import { renderUiView, type UiViews } from './generated/view.js';

export type AppViews = {
    route: Record<string, unknown>;
    categories: Record<string, unknown>;
    todos: Record<string, unknown>;
};

function uiViewsOf(views: AppViews): UiViews {
    return {
        routeView: views.route,
        categoryView: views.categories,
        todoView: views.todos
    };
}

function generatedView(views: AppViews): HTMLElement {
    const host = document.createElement('div');
    host.innerHTML = renderUiView(uiViewsOf(views));
    const root = host.querySelector<HTMLElement>('[data-ui-view]');
    if (!root) {
        throw new Error('generated UI view missing');
    }
    stampChrome(root, views);
    return root;
}

function stampChrome(root: HTMLElement, views: AppViews): void {
    const categoryId = String(views.categories.categoryId ?? views.route.categoryId ?? '');
    root.querySelector('[data-list="category"]')?.classList.add('category-list');
    root.querySelector('[data-list="todo"]')?.classList.add('todo-list');
    for (const row of root.querySelectorAll<HTMLElement>('[data-list-item="category"]')) {
        if (row.dataset.itemCategoryId === categoryId) {
            row.classList.add('selected');
        }
        if (row.querySelector('[data-ui="editedCategory"]')) {
            row.classList.add('editing');
        }
    }
    for (const row of root.querySelectorAll<HTMLElement>('[data-list-item="todo"]')) {
        if (row.dataset.itemDone === 'true') {
            row.classList.add('completed');
        }
        const due = row.dataset.itemDueStatus;
        if (due) {
            row.classList.add(`due-${due}`);
        }
        if (row.querySelector('[data-ui="editTodo"]')) {
            row.classList.add('editing');
        }
    }
}

function outer(root: HTMLElement, selector: string): string {
    return root.querySelector(selector)?.outerHTML ?? '';
}

export function renderApp(views: AppViews): string {
    const view = generatedView(views);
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
            ${outer(view, '[data-list="category"]')}
            ${outer(view, 'form[data-ui="newCategory"]')}
          </aside>
          <section class="todoapp">
            <header class="header">
              <h1>todos</h1>
              ${outer(view, '[data-ui="toggleAll"]')}
              ${outer(view, 'form[data-ui="newTodo"]')}
            </header>
            <section class="main">
              ${outer(view, '[data-list="todo"]')}
            </section>
            <footer class="footer">
              <span class="todo-count">${escapeHtml(String(views.todos.itemsLeftLabel ?? ''))}</span>
              ${outer(view, 'form[data-ui="filters"]')}
              ${outer(view, '[data-ui="clearDone"]')}
            </footer>
          </section>
        </div>
        <p class="info">
          Category <code>${escapeHtml(categoryName || '…')}</code> · API via MetaCode todo server
        </p>
      </div>
    `;
}
