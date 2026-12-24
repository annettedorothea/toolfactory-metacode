import type { CategoriesEffects } from '../generated/categories/categoriesEffects.js';
import type { CommonsEffects } from '../generated/commons/commonsEffects.js';
import type { TodosEffects } from '../generated/todos/todosEffects.js';
import { STORAGE_TOKEN_KEY } from '../config.js';
import { getState, notify } from './todoStore.js';

export function writeRouteState(categoryId: string, categoryName: string, filter: string): void {
    const state = getState();
    const normalized = filter === 'open' || filter === 'done' ? filter : 'all';
    state.categoryId = categoryId;
    state.categoryName = categoryName;
    state.filter = normalized;
}

function createSetRoute(history: boolean): CommonsEffects['setRoute'] {
    return async ({ categoryId, categoryName, filter }) => {
        writeRouteState(categoryId, categoryName, filter);
        if (history) {
            const normalized = filter === 'open' || filter === 'done' ? filter : 'all';
            const next = `/${encodeURIComponent(categoryName)}/${normalized}`;
            if (`${window.location.pathname}${window.location.search}` !== next) {
                window.history.pushState(null, '', next);
            }
        }
        notify();
    };
}

export function createCommonsEffects(history = true): CommonsEffects {
    return {
        setRoute: createSetRoute(history),
        async setError({ error }) {
            getState().error = error;
            notify();
        },
        async unsetError() {
            getState().error = undefined;
            notify();
        },
        async applySession({ session }) {
            const state = getState();
            state.session = { ...session };
            localStorage.setItem(STORAGE_TOKEN_KEY, session.token);
            state.error = undefined;
            notify();
        },
        async clearSession() {
            const state = getState();
            state.session = undefined;
            localStorage.removeItem(STORAGE_TOKEN_KEY);
            notify();
        }
    };
}

export function createCategoriesEffects(history = true): CategoriesEffects {
    const setRoute = createSetRoute(history);
    return {
        setRoute,
        async setCategories({ categories }) {
            getState().categories = categories;
            notify();
        },
        async setCategoryDraft({ value }) {
            getState().categoryDraft = value;
            notify();
        },
        async clearCategoryDraft() {
            getState().categoryDraft = '';
            notify();
        },
        async beginCategoryEdit({ categoryId, name }) {
            const state = getState();
            state.editingCategoryId = categoryId;
            state.editedCategoryName = name;
            notify();
        },
        async setEditedCategoryName({ name }) {
            getState().editedCategoryName = name;
            notify();
        },
        async endCategoryEdit() {
            const state = getState();
            state.editingCategoryId = '';
            state.editedCategoryName = '';
            notify();
        }
    };
}

export function createTodosEffects(history = true): TodosEffects {
    const setRoute = createSetRoute(history);
    return {
        setRoute,
        async setTodos({ todoList }) {
            getState().todos = todoList;
            notify();
        },
        async setUserNames({ names }) {
            getState().userNames = names;
            notify();
        },
        async setDraft({ value }) {
            getState().draft = value;
            notify();
        },
        async setDraftDueDate({ value }) {
            getState().draftDueDate = value;
            notify();
        },
        async setDraftAssignee({ value }) {
            getState().draftAssignee = value;
            notify();
        },
        async clearDraft() {
            const state = getState();
            state.draft = '';
            state.draftDueDate = '';
            state.draftAssignee = '';
            notify();
        },
        async beginEdit({ todoId, description, dueDate }) {
            const state = getState();
            state.editingId = todoId;
            state.editedDescription = description;
            state.editedDueDate = dueDate;
            notify();
        },
        async setEditedDescription({ description }) {
            getState().editedDescription = description;
            notify();
        },
        async setEditedDueDate({ dueDate }) {
            getState().editedDueDate = dueDate;
            notify();
        },
        async endEdit() {
            const state = getState();
            state.editingId = '';
            state.editedDescription = '';
            state.editedDueDate = '';
            notify();
        }
    };
}
