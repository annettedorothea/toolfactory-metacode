import type { CategoriesLookups } from '../generated/categories/categoriesLookups.js';
import type { CommonsLookups } from '../generated/commons/commonsLookups.js';
import type { TodosLookups } from '../generated/todos/todosLookups.js';
import { appLoading, getState } from './todoStore.js';

export function createCommonsLookups(): CommonsLookups {
    return {
        async categoryId() {
            return getState().categoryId;
        },
        async categoryName() {
            return getState().categoryName;
        },
        async filter() {
            return getState().filter;
        },
        async loading() {
            return appLoading();
        },
        async error() {
            const error = getState().error;
            return error ? { error } : {};
        },
        async categoryById(categoryId) {
            const category = getState().categories.find((item) => item.categoryId === categoryId);
            if (!category) {
                throw new Error(`category ${categoryId} does not exist.`);
            }
            return category;
        }
    };
}

export function createCategoriesLookups(): CategoriesLookups {
    return {
        async categoryId() {
            return getState().categoryId;
        },
        async categoryName() {
            return getState().categoryName;
        },
        async filter() {
            return getState().filter;
        },
        async categories() {
            return getState().categories;
        },
        async categoryById(categoryId) {
            const category = getState().categories.find((item) => item.categoryId === categoryId);
            if (!category) {
                throw new Error(`category ${categoryId} does not exist.`);
            }
            return category;
        },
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
        async categoryId() {
            return getState().categoryId;
        },
        async categoryName() {
            return getState().categoryName;
        },
        async filter() {
            return getState().filter;
        },
        async draft() {
            return getState().draft;
        },
        async draftDueDate() {
            return getState().draftDueDate;
        },
        async draftAssignee() {
            return getState().draftAssignee;
        },
        async editingId() {
            return getState().editingId;
        },
        async editedDescription() {
            return getState().editedDescription;
        },
        async editedDueDate() {
            return getState().editedDueDate;
        },
        async todos() {
            return getState().todos;
        },
        async userNames() {
            return getState().userNames;
        },
        async todoById(todoId) {
            const todo = getState().todos.find((item) => item.id === todoId);
            if (!todo) {
                throw new Error(`todo ${todoId} does not exist.`);
            }
            return todo;
        },
        async loading() {
            return appLoading();
        }
    };
}
