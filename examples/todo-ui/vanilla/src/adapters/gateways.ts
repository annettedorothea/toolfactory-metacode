import type { CategoriesGateways } from '../generated/categories/categoriesGateways.js';
import type { TodosGateways } from '../generated/todos/todosGateways.js';
import { createProductClient } from '../http/productClient.js';

const DEMO_API_KEY = 'demo-api-key';

function isHttpStatus(error: unknown, status: number): boolean {
    return (
        typeof error === 'object' && error !== null && 'status' in error && error.status === status
    );
}

export function createCategoriesGateways(baseUrl = ''): CategoriesGateways {
    const client = createProductClient({ baseUrl, credential: DEMO_API_KEY });

    return {
        async fetchCategories() {
            return client.todoGetAllCategories();
        },

        async apiCreateCategory(name) {
            const body = await client.todoCreateCategory({ name });
            return body.category;
        },

        async apiUpdateCategory(categoryId, name) {
            try {
                const body = await client.todoUpdateCategory({ categoryId, name });
                return { ok: true, conflict: false, category: body.category };
            } catch (error) {
                if (isHttpStatus(error, 409)) {
                    return { ok: false, conflict: true, category: undefined };
                }
                throw error;
            }
        },

        async apiDeleteCategory(targetCategoryId) {
            await client.todoDeleteCategory({ categoryId: targetCategoryId });
            return true;
        }
    };
}

export function createTodosGateways(baseUrl = ''): TodosGateways {
    const client = createProductClient({ baseUrl });

    return {
        async fetchTodos(categoryId) {
            try {
                const body = await client.todoGetAllTodos({ categoryId });
                return { found: true, todoList: body.todoList };
            } catch (error) {
                if (isHttpStatus(error, 400)) {
                    return { found: false, todoList: [] };
                }
                throw error;
            }
        },

        async fetchUserNames() {
            return client.todoGetUserNames();
        },

        async apiCreateTodo(description, categoryId, dueDate, assignee) {
            const trimmedDue = dueDate.trim();
            const trimmedAssignee = assignee.trim();
            await client.todoCreateTodo({
                description,
                categoryId,
                ...(trimmedDue.length > 0 ? { dueDate: trimmedDue } : {}),
                ...(trimmedAssignee.length > 0 ? { assignee: trimmedAssignee } : {})
            });
            return true;
        },

        async apiToggleTodo(todoId) {
            await client.todoToggleTodo({ todoId });
            return true;
        },

        async apiToggleAll(categoryId) {
            await client.todoToggleAll({ categoryId });
            return true;
        },

        async apiUpdateTodo(todoId, description, dueDate) {
            await client.todoUpdateTodo({
                todoId,
                description,
                dueDate: dueDate ?? ''
            });
            return true;
        },

        async apiDeleteTodo(todoId) {
            await client.todoDeleteTodo({ todoId });
            return true;
        },

        async apiClearDone(categoryId) {
            await client.todoClearDone({ categoryId });
            return true;
        }
    };
}
