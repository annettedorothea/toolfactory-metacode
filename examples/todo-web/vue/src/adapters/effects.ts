import type { CategoriesEffects } from '../generated/categories/categoriesEffects.js';
import type { CommonsEffects } from '../generated/commons/commonsEffects.js';
import type { TodosEffects } from '../generated/todos/todosEffects.js';
import { useTodoStore } from '../stores/todoStore.js';

const setRoute: CommonsEffects['setRoute'] = async ({ categoryId, categoryName, filter }) => {
    const store = useTodoStore();
    const normalized = filter === 'open' || filter === 'done' ? filter : 'all';
    store.categoryId = categoryId;
    store.categoryName = categoryName;
    store.filter = normalized;
    const next = `/${encodeURIComponent(categoryName)}/${normalized}`;
    if (`${window.location.pathname}${window.location.search}` !== next) {
        window.history.pushState(null, '', next);
    }
};

export function createCommonsEffects(): CommonsEffects {
    return { setRoute };
}

export function createCategoriesEffects(): CategoriesEffects {
    return {
        setRoute,
        async setCategories({ categories }) {
            useTodoStore().categories = categories;
        },
        async setCategoryDraft({ value }) {
            useTodoStore().categoryDraft = value;
        },
        async clearCategoryDraft() {
            useTodoStore().categoryDraft = '';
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

export function createTodosEffects(): TodosEffects {
    return {
        setRoute,
        async setTodos({ todoList }) {
            useTodoStore().todos = todoList;
        },
        async setUserNames({ names }) {
            useTodoStore().userNames = names;
        },
        async setDraft({ value }) {
            useTodoStore().draft = value;
        },
        async setDraftDueDate({ value }) {
            useTodoStore().draftDueDate = value;
        },
        async setDraftAssignee({ value }) {
            useTodoStore().draftAssignee = value;
        },
        async clearDraft() {
            const store = useTodoStore();
            store.draft = '';
            store.draftDueDate = '';
            store.draftAssignee = '';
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
        }
    };
}
