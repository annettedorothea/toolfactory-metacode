import type { CategoriesLookups } from '../generated/categories/categoriesLookups.js';
import type { TodosLookups } from '../generated/todos/todosLookups.js';
import { getState } from './todoStore.js';

export function createCategoriesLookups(): CategoriesLookups {
    return {
        async categoryDraft() {
            return getState().categoryDraft;
        },
        async editingCategoryId() {
            return getState().editingCategoryId;
        },
        async editedCategoryName() {
            return getState().editedCategoryName;
        }
    };
}

export function createTodosLookups(): TodosLookups {
    return {
        async draft() {
            return getState().draft;
        },
        async draftDueDate() {
            return getState().draftDueDate;
        },
        async draftAssignee() {
            return getState().draftAssignee;
        },
        async currentCategoryId() {
            return getState().categoryId;
        },
        async currentCategoryName() {
            return getState().categoryName;
        },
        async currentFilter() {
            return getState().filter;
        },
        async todos() {
            return getState().todos;
        },
        async userNames() {
            return getState().userNames;
        },
        async editingId() {
            return getState().editingId;
        },
        async editedDescription() {
            return getState().editedDescription;
        },
        async editedDueDate() {
            return getState().editedDueDate;
        }
    };
}
