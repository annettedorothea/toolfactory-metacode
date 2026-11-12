import type { TodoClientApi } from '../generated/todoClient/todoClientApi.js';
import { getState } from '../adapters/todoStore.js';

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

export function bindRoot(root: HTMLElement, todo: TodoClientApi): void {
    root.addEventListener('input', (event) => {
        const el = actionOf(event.target);
        if (!el) return;
        const value = (event.target as HTMLInputElement).value;
        const action = el.dataset.action;
        void (async () => {
            if (action === 'draft') {
                await todo.newTodoChanged({ value });
            } else if (action === 'draft-due') {
                await todo.newTodoDueDateChanged({ value });
            } else if (action === 'category-draft') {
                await todo.newCategoryChanged({ value });
            } else if (action === 'edited-todo-input') {
                await todo.editedTodoChanged({ description: value });
            } else if (action === 'edited-todo-due') {
                await todo.editedTodoDueDateChanged({ dueDate: value });
            } else if (action === 'edited-category-input') {
                await todo.editedCategoryChanged({ name: value });
            }
        })();
    });

    root.addEventListener('keydown', (event) => {
        const el = actionOf(event.target);
        if (!el) return;
        const action = el.dataset.action;
        const keyCode = keyCodeOf(event);
        const state = getState();
        void (async () => {
            if (action === 'draft' || action === 'draft-due') {
                await todo.newTodoKeyPressed({
                    keyCode,
                    description: state.draft,
                    dueDate: state.draftDueDate,
                    categoryId: state.categoryId,
                    categoryName: state.categoryName,
                    filter: state.filter
                });
            } else if (action === 'category-draft') {
                await todo.newCategoryKeyPressed({
                    keyCode,
                    name: state.categoryDraft,
                    filter: state.filter
                });
            } else if (action === 'edited-todo-input' || action === 'edited-todo-due') {
                const todoId = el.dataset.todoId ?? '';
                await todo.editedTodoKeyPressed({
                    keyCode,
                    todoId,
                    description: state.editedDescription,
                    dueDate: state.editedDueDate,
                    categoryId: state.categoryId,
                    categoryName: state.categoryName,
                    filter: state.filter
                });
            } else if (action === 'edited-category-input') {
                const id = el.dataset.categoryId ?? '';
                await todo.editedCategoryKeyPressed({
                    keyCode,
                    targetCategoryId: id,
                    name: state.editedCategoryName,
                    activeCategoryId: state.categoryId,
                    filter: state.filter
                });
            }
        })();
    });

    root.addEventListener('change', (event) => {
        const el = actionOf(event.target);
        if (!el) return;
        const action = el.dataset.action;
        const state = getState();
        void (async () => {
            if (action === 'toggle-todo') {
                await todo.toggleTodo({
                    todoId: el.dataset.todoId ?? '',
                    categoryId: state.categoryId,
                    categoryName: state.categoryName,
                    filter: state.filter
                });
            } else if (action === 'toggle-all') {
                await todo.toggleAll({
                    categoryId: state.categoryId,
                    categoryName: state.categoryName,
                    filter: state.filter
                });
            }
        })();
    });

    root.addEventListener('click', (event) => {
        const el = actionOf(event.target);
        if (!el) return;
        const action = el.dataset.action;
        const state = getState();
        void (async () => {
            if (action === 'filter') {
                event.preventDefault();
                const next = el.dataset.filter;
                if (next === 'all' || next === 'open' || next === 'done') {
                    await todo.changeFilter({
                        categoryId: state.categoryId,
                        categoryName: state.categoryName,
                        filter: next
                    });
                }
            } else if (action === 'select-category') {
                await todo.selectCategory({
                    categoryId: el.dataset.categoryId ?? '',
                    categoryName: el.dataset.categoryName ?? '',
                    filter: state.filter
                });
            } else if (action === 'delete-category') {
                await todo.removeCategory({
                    targetCategoryId: el.dataset.categoryId ?? '',
                    activeCategoryId: state.categoryId,
                    filter: state.filter
                });
            } else if (action === 'delete-todo') {
                await todo.deleteTodo({
                    todoId: el.dataset.todoId ?? '',
                    categoryId: state.categoryId,
                    categoryName: state.categoryName,
                    filter: state.filter
                });
            } else if (action === 'clear-done') {
                await todo.clearDone({
                    categoryId: state.categoryId,
                    categoryName: state.categoryName,
                    filter: state.filter
                });
            }
        })();
    });

    root.addEventListener('dblclick', (event) => {
        const el = actionOf(event.target);
        if (!el) return;
        const action = el.dataset.action;
        void (async () => {
            if (action === 'edit-todo') {
                await todo.editTodo({
                    todoId: el.dataset.todoId ?? '',
                    description: el.dataset.description ?? '',
                    dueDate: el.dataset.dueDate ?? ''
                });
            } else if (action === 'select-category') {
                await todo.editCategory({
                    categoryId: el.dataset.categoryId ?? '',
                    name: el.dataset.categoryName ?? ''
                });
            }
        })();
    });
}
