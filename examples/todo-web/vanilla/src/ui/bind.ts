import type { CommonsModules } from '../generated/commons/commonsApi.js';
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
        const state = getState();
        void (async () => {
            if (action === 'draft' || action === 'draft-due' || action === 'draft-assignee') {
                await todos.newTodoKeyPressed({
                    keyCode,
                    description: state.draft,
                    dueDate: state.draftDueDate,
                    assignee: state.draftAssignee,
                    categoryId: state.categoryId,
                    categoryName: state.categoryName,
                    filter: state.filter
                });
            } else if (action === 'category-draft') {
                await categories.newCategoryKeyPressed({
                    keyCode,
                    name: state.categoryDraft,
                    filter: state.filter
                });
            } else if (action === 'edited-todo-input' || action === 'edited-todo-due') {
                const todoId = el.dataset.todoId ?? '';
                await todos.editedTodoKeyPressed({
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
                await categories.editedCategoryKeyPressed({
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
                await todos.toggleTodo({
                    todoId: el.dataset.todoId ?? '',
                    categoryId: state.categoryId,
                    categoryName: state.categoryName,
                    filter: state.filter
                });
            } else if (action === 'toggle-all') {
                await todos.toggleAll({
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
                    await commons.changeFilter({
                        categoryId: state.categoryId,
                        categoryName: state.categoryName,
                        filter: next
                    });
                }
            } else if (action === 'select-category') {
                await commons.selectCategory({
                    categoryId: el.dataset.categoryId ?? '',
                    categoryName: el.dataset.categoryName ?? '',
                    filter: state.filter
                });
            } else if (action === 'delete-category') {
                await categories.removeCategory({
                    targetCategoryId: el.dataset.categoryId ?? '',
                    activeCategoryId: state.categoryId,
                    filter: state.filter
                });
            } else if (action === 'delete-todo') {
                await todos.deleteTodo({
                    todoId: el.dataset.todoId ?? '',
                    categoryId: state.categoryId,
                    categoryName: state.categoryName,
                    filter: state.filter
                });
            } else if (action === 'clear-done') {
                await todos.clearDone({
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
                await todos.editTodo({
                    todoId: el.dataset.todoId ?? '',
                    description: el.dataset.description ?? '',
                    dueDate: el.dataset.dueDate ?? ''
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
