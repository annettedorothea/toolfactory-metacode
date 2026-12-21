import type { CommonsModules } from '../generated/commons/commonsApi.js';

function keyCodeOf(event: KeyboardEvent): number {
    if (event.key === 'Enter') return 13;
    if (event.key === 'Escape') return 27;
    return event.keyCode;
}

function actionOf(target: EventTarget | null): HTMLElement | null {
    if (!(target instanceof Element)) {
        return null;
    }
    return target.closest('[data-action]') as HTMLElement | null;
}

export function bindRoot(root: HTMLElement, modules: CommonsModules): void {
    const { commons, categories, todos } = modules;
    root.addEventListener('input', (event) => {
        const el = actionOf(event.target);
        if (!el) return;
        const value = (event.target as HTMLInputElement).value;
        const action = el.dataset.action;
        void (async () => {
            if (action === 'draft') {
                await todos.newTodoChanged({ value });
            } else if (action === 'draft-due') {
                await todos.newTodoDueDateChanged({ value });
            } else if (action === 'draft-assignee') {
                await todos.newTodoAssigneeChanged({ value });
            } else if (action === 'category-draft') {
                await categories.newCategoryChanged({ value });
            } else if (action === 'edited-todo-input') {
                await todos.editedTodoChanged({ description: value });
            } else if (action === 'edited-todo-due') {
                await todos.editedTodoDueDateChanged({ dueDate: value });
            } else if (action === 'edited-category-input') {
                await categories.editedCategoryChanged({ name: value });
            }
        })();
    });

    root.addEventListener('keydown', (event) => {
        const el = actionOf(event.target);
        if (!el) return;
        const action = el.dataset.action;
        const keyCode = keyCodeOf(event);
        void (async () => {
            if (action === 'draft' || action === 'draft-due' || action === 'draft-assignee') {
                await todos.newTodoKeyPressed({ keyCode });
            } else if (action === 'category-draft') {
                await categories.newCategoryKeyPressed({ keyCode });
            } else if (action === 'edited-todo-input' || action === 'edited-todo-due') {
                await todos.editedTodoKeyPressed({ keyCode });
            } else if (action === 'edited-category-input') {
                await categories.editedCategoryKeyPressed({ keyCode });
            }
        })();
    });

    root.addEventListener('change', (event) => {
        const el = actionOf(event.target);
        if (!el) return;
        const action = el.dataset.action;
        void (async () => {
            if (action === 'toggle-todo') {
                await todos.toggleTodo({
                    todoId: el.dataset.todoId ?? ''
                });
            } else if (action === 'toggle-all') {
                await todos.toggleAll({});
            }
        })();
    });

    root.addEventListener('click', (event) => {
        const el = actionOf(event.target);
        if (!el) return;
        const action = el.dataset.action;
        void (async () => {
            if (action === 'filter') {
                event.preventDefault();
                const next = el.dataset.filter;
                if (next === 'all' || next === 'open' || next === 'done') {
                    await commons.changeFilter({ filter: next });
                }
            } else if (action === 'select-category') {
                await commons.selectCategory({
                    categoryId: el.dataset.categoryId ?? '',
                    categoryName: el.dataset.categoryName ?? ''
                });
            } else if (action === 'delete-category') {
                await categories.removeCategory({
                    targetCategoryId: el.dataset.categoryId ?? ''
                });
            } else if (action === 'delete-todo') {
                await todos.deleteTodo({
                    todoId: el.dataset.todoId ?? ''
                });
            } else if (action === 'clear-done') {
                await todos.clearDone({});
            }
        })();
    });

    root.addEventListener('dblclick', (event) => {
        const el = actionOf(event.target);
        if (!el) return;
        const action = el.dataset.action;
        void (async () => {
            if (action === 'edit-todo') {
                await todos.editTodo({
                    todoId: el.dataset.todoId ?? ''
                });
            } else if (action === 'select-category') {
                await categories.editCategory({
                    categoryId: el.dataset.categoryId ?? '',
                    name: el.dataset.categoryName ?? ''
                });
            }
        })();
    });
}
