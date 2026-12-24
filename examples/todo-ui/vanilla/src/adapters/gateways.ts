import { beginOauthLogin, completeOauthCallback } from '../auth/oauth.js';
import type { CategoriesGateways } from '../generated/categories/categoriesGateways.js';
import type { CommonsGateways } from '../generated/commons/commonsGateways.js';
import type { TodosGateways } from '../generated/todos/todosGateways.js';
import type { TodoItem } from '../generated/todos/todosTypes.js';
import { createProductClient } from '../http/productClient.js';
import { getState } from './todoStore.js';

function isHttpStatus(error: unknown, status: number): boolean {
    return (
        typeof error === 'object' && error !== null && 'status' in error && error.status === status
    );
}

function productClient(baseUrl = '') {
    return createProductClient({
        baseUrl,
        credential: getState().session?.token
    });
}

function asTodoItem(todo: {
    id: string;
    description: string;
    done: boolean;
    createdDateTime: string;
    dueDate?: string;
    assignee?: string;
    dueStatus: string;
}): TodoItem {
    return {
        ...todo,
        canMutate: false
    };
}

export function createCommonsGateways(): CommonsGateways {
    return {
        beginOauthLogin,
        completeOauthCallback
    };
}

export function createCategoriesGateways(baseUrl = ''): CategoriesGateways {
    return {
        async fetchCategories() {
            return productClient(baseUrl).todoGetAllCategories();
        },

        async apiCreateCategory(name) {
            const body = await productClient(baseUrl).todoCreateCategory({ name });
            return body.category;
        },

        async apiUpdateCategory(categoryId, name) {
            try {
                const body = await productClient(baseUrl).todoUpdateCategory({ categoryId, name });
                return { ok: true, conflict: false, category: body.category };
            } catch (error) {
                if (isHttpStatus(error, 409)) {
                    return { ok: false, conflict: true, category: undefined };
                }
                throw error;
            }
        },

        async apiDeleteCategory(targetCategoryId) {
            await productClient(baseUrl).todoDeleteCategory({ categoryId: targetCategoryId });
            return true;
        }
    };
}

export function createTodosGateways(baseUrl = ''): TodosGateways {
    return {
        async fetchTodos(categoryId) {
            try {
                const body = await productClient(baseUrl).todoGetAllTodos({ categoryId });
                return { found: true, todoList: body.todoList.map(asTodoItem) };
            } catch (error) {
                if (isHttpStatus(error, 400)) {
                    return { found: false, todoList: [] };
                }
                throw error;
            }
        },

        async fetchUserNames() {
            return productClient(baseUrl).todoGetUserNames();
        },

        async apiCreateTodo(description, categoryId, dueDate, assignee) {
            const trimmedDue = dueDate.trim();
            const session = getState().session;
            await productClient(baseUrl).todoCreateTodo({
                description,
                categoryId,
                ...(trimmedDue.length > 0 ? { dueDate: trimmedDue } : {}),
                ...(session?.role === 'admin' && assignee.trim().length > 0
                    ? { assignee: assignee.trim() }
                    : {})
            });
            return true;
        },

        async apiToggleTodo(todoId) {
            await productClient(baseUrl).todoToggleTodo({ todoId });
            return true;
        },

        async apiToggleAll(categoryId) {
            await productClient(baseUrl).todoToggleAll({ categoryId });
            return true;
        },

        async apiUpdateTodo(todoId, description, dueDate) {
            await productClient(baseUrl).todoUpdateTodo({
                todoId,
                description,
                dueDate: dueDate ?? ''
            });
            return true;
        },

        async apiDeleteTodo(todoId) {
            await productClient(baseUrl).todoDeleteTodo({ todoId });
            return true;
        },

        async apiClearDone(categoryId) {
            await productClient(baseUrl).todoClearDone({ categoryId });
            return true;
        }
    };
}
