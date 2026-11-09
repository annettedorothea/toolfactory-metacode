import type { TodoClientEffects } from '../generated/todoClient/todoClientEffects.js';
import { useTodoStore } from '../stores/todoStore.js';

export function createEffects(): TodoClientEffects {
    return {
        async setRoute({ categoryId, categoryName, filter }) {
            const store = useTodoStore();
            const normalized = filter === 'open' || filter === 'done' ? filter : 'all';
            store.categoryId = categoryId;
            store.categoryName = categoryName;
            store.filter = normalized;
            const next = `/${encodeURIComponent(categoryName)}/${normalized}`;
            if (`${window.location.pathname}${window.location.search}` !== next) {
                window.history.pushState(null, '', next);
            }
        },
        async setTodos({ todoList }) {
            useTodoStore().todos = todoList;
        },
        async setCategories({ categories }) {
            useTodoStore().categories = categories;
        },
        async setDraft({ value }) {
            useTodoStore().draft = value;
        },
        async setDraftDueDate({ value }) {
            useTodoStore().draftDueDate = value;
        },
        async clearDraft() {
            const store = useTodoStore();
            store.draft = '';
            store.draftDueDate = '';
        },
        async setCategoryDraft({ value }) {
            useTodoStore().categoryDraft = value;
        },
        async clearCategoryDraft() {
            useTodoStore().categoryDraft = '';
        },
        async beginEdit({ todoId, description, dueDate }) {
            const store = useTodoStore();
            store.editingId = todoId;
            store.editedDescription = description;
            store.editedDueDate = dueDate;
        },
        async setEditedDescription({ description }) {
            useTodoStore().editedDescription = description;
        },
        async setEditedDueDate({ dueDate }) {
            useTodoStore().editedDueDate = dueDate;
        },
        async endEdit() {
            const store = useTodoStore();
            store.editingId = '';
            store.editedDescription = '';
            store.editedDueDate = '';
        },
        async beginCategoryEdit({ categoryId, name }) {
            const store = useTodoStore();
            store.editingCategoryId = categoryId;
            store.editedCategoryName = name;
        },
        async setEditedCategoryName({ name }) {
            useTodoStore().editedCategoryName = name;
        },
        async endCategoryEdit() {
            const store = useTodoStore();
            store.editingCategoryId = '';
            store.editedCategoryName = '';
        }
    };
}
