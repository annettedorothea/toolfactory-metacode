import type { TodoClientEffects } from '../generated/todoClient/todoClientEffects.js';
import { getState, notify } from './todoStore.js';

export function createEffects(): TodoClientEffects {
    return {
        async setRoute({ categoryId, categoryName, filter }) {
            const state = getState();
            const normalized = filter === 'open' || filter === 'done' ? filter : 'all';
            state.categoryId = categoryId;
            state.categoryName = categoryName;
            state.filter = normalized;
            const next = `/${encodeURIComponent(categoryName)}/${normalized}`;
            if (`${window.location.pathname}${window.location.search}` !== next) {
                window.history.pushState(null, '', next);
            }
            notify();
        },
        async setTodos({ todoList }) {
            getState().todos = todoList;
            notify();
        },
        async setCategories({ categories }) {
            getState().categories = categories;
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
        async clearDraft() {
            const state = getState();
            state.draft = '';
            state.draftDueDate = '';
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
