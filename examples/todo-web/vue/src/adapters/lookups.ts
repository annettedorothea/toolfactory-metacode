import type { CategoriesLookups } from '../generated/categories/categoriesLookups.js';
import type { TodosLookups } from '../generated/todos/todosLookups.js';
import { useTodoStore } from '../stores/todoStore.js';

export function createCategoriesLookups(): CategoriesLookups {
    return {
        async categoryDraft() {
            return useTodoStore().categoryDraft;
        },
        async editingCategoryId() {
            return useTodoStore().editingCategoryId;
        },
        async editedCategoryName() {
            return useTodoStore().editedCategoryName;
        }
    };
}

export function createTodosLookups(): TodosLookups {
    return {
        async draft() {
            return useTodoStore().draft;
        },
        async draftDueDate() {
            return useTodoStore().draftDueDate;
        },
        async draftAssignee() {
            return useTodoStore().draftAssignee;
        },
        async currentCategoryId() {
            return useTodoStore().categoryId;
        },
        async currentCategoryName() {
            return useTodoStore().categoryName;
        },
        async currentFilter() {
            return useTodoStore().filter;
        },
        async todos() {
            return useTodoStore().todos;
        },
        async userNames() {
            return useTodoStore().userNames;
        },
        async editingId() {
            return useTodoStore().editingId;
        },
        async editedDescription() {
            return useTodoStore().editedDescription;
        },
        async editedDueDate() {
            return useTodoStore().editedDueDate;
        }
    };
}
