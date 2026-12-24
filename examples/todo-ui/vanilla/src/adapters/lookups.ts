import type { CategoriesLookups } from '../generated/categories/categoriesLookups.js';
import type { CommonsLookups } from '../generated/commons/commonsLookups.js';
import type { TodosLookups } from '../generated/todos/todosLookups.js';
import type { TodoItem } from '../generated/todos/todosTypes.js';
import { appLoading, getState } from './todoStore.js';

function canMutateTodo(todo: TodoItem): boolean {
    const session = getState().session;
    if (!session?.customerId) {
        return false;
    }
    return session.role === 'admin' || todo.assignee === session.customerId;
}

function withMutateFlag(todo: TodoItem): TodoItem {
    return { ...todo, canMutate: canMutateTodo(todo) };
}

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
        },
        async loggedIn() {
            return Boolean(getState().session?.customerId);
        },
        async customerId() {
            return getState().session?.customerId ?? '';
        },
        async role() {
            return getState().session?.role ?? '';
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
        },
        async role() {
            return getState().session?.role ?? '';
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
            return getState().todos.map(withMutateFlag);
        },
        async userNames() {
            return getState().userNames;
        },
        async todoById(todoId) {
            const todo = getState().todos.find((item) => item.id === todoId);
            if (!todo) {
                throw new Error(`todo ${todoId} does not exist.`);
            }
            return withMutateFlag(todo);
        },
        async loading() {
            return appLoading();
        },
        async loggedIn() {
            return Boolean(getState().session?.customerId);
        },
        async customerId() {
            return getState().session?.customerId ?? '';
        },
        async role() {
            return getState().session?.role ?? '';
        }
    };
}
