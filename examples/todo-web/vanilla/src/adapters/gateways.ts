import type { CategoriesGateways } from '../generated/categories/categoriesGateways.js';
import type { Category } from '../generated/categories/categoriesTypes.js';
import type { TodosGateways } from '../generated/todos/todosGateways.js';
import type { TodoItem } from '../generated/todos/todosTypes.js';

async function readJson<T>(res: Response): Promise<T> {
    return (await res.json()) as T;
}

export function createCategoriesGateways(baseUrl = ''): CategoriesGateways {
    const api = (path: string) => `${baseUrl}${path}`;

    return {
        async fetchCategories() {
            const res = await fetch(api('/api/categories'));
            if (!res.ok) {
                throw new Error(`fetchCategories failed: ${res.status}`);
            }
            const body = await readJson<{ categories: Category[] }>(res);
            return { categories: body.categories };
        },

        async apiCreateCategory(name) {
            const res = await fetch(api('/api/category/create'), {
                method: 'POST',
                headers: {
                    'content-type': 'application/json',
                    'x-api-key': 'demo-api-key'
                },
                body: JSON.stringify({ name })
            });
            if (!res.ok) {
                throw new Error(`apiCreateCategory failed: ${res.status}`);
            }
            const body = await readJson<{ category: Category }>(res);
            return body.category;
        },

        async apiUpdateCategory(categoryId, name) {
            const res = await fetch(api('/api/category/update'), {
                method: 'PUT',
                headers: {
                    'content-type': 'application/json',
                    'x-api-key': 'demo-api-key'
                },
                body: JSON.stringify({ categoryId, name })
            });
            if (res.status === 409) {
                return { ok: false, conflict: true, category: undefined };
            }
            if (!res.ok) {
                throw new Error(`apiUpdateCategory failed: ${res.status}`);
            }
            const body = await readJson<{ category: Category }>(res);
            return { ok: true, conflict: false, category: body.category };
        },

        async apiDeleteCategory(targetCategoryId) {
            const res = await fetch(
                api(`/api/category/delete?categoryId=${encodeURIComponent(targetCategoryId)}`),
                {
                    method: 'DELETE',
                    headers: { 'x-api-key': 'demo-api-key' }
                }
            );
            if (!res.ok) {
                throw new Error(`apiDeleteCategory failed: ${res.status}`);
            }
            return true;
        }
    };
}

export function createTodosGateways(baseUrl = ''): TodosGateways {
    const api = (path: string) => `${baseUrl}${path}`;

    return {
        async fetchTodos(categoryId) {
            const res = await fetch(
                api(`/api/todos/all?categoryId=${encodeURIComponent(categoryId)}`)
            );
            if (!res.ok) {
                throw new Error(`fetchTodos failed: ${res.status}`);
            }
            const body = await readJson<{ todoList: TodoItem[] | null }>(res);
            if (body.todoList === null) {
                return { found: false, todoList: [] };
            }
            return { found: true, todoList: body.todoList };
        },

        async fetchUserNames() {
            const res = await fetch(api('/api/users/names'));
            if (!res.ok) {
                throw new Error(`fetchUserNames failed: ${res.status}`);
            }
            const body = await readJson<{ names: string[] }>(res);
            return { names: body.names };
        },

        async apiCreateTodo(description, categoryId, dueDate, assignee) {
            const trimmedDue = dueDate.trim();
            const trimmedAssignee = assignee.trim();
            const res = await fetch(api('/api/todos/create'), {
                method: 'POST',
                headers: { 'content-type': 'application/json' },
                body: JSON.stringify({
                    description,
                    categoryId,
                    ...(trimmedDue.length > 0 ? { dueDate: trimmedDue } : {}),
                    ...(trimmedAssignee.length > 0 ? { assignee: trimmedAssignee } : {})
                })
            });
            if (!res.ok) {
                throw new Error(`apiCreateTodo failed: ${res.status}`);
            }
            return true;
        },

        async apiToggleTodo(todoId) {
            const res = await fetch(
                api(`/api/todos/toggle?todoId=${encodeURIComponent(todoId)}`),
                { method: 'PUT' }
            );
            if (!res.ok) {
                throw new Error(`apiToggleTodo failed: ${res.status}`);
            }
            return true;
        },

        async apiToggleAll(categoryId) {
            const res = await fetch(
                api(`/api/todos/toggle-all?categoryId=${encodeURIComponent(categoryId)}`),
                { method: 'PUT' }
            );
            if (!res.ok) {
                throw new Error(`apiToggleAll failed: ${res.status}`);
            }
            return true;
        },

        async apiUpdateTodo(todoId, description, dueDate) {
            const res = await fetch(api('/api/todos/update'), {
                method: 'PUT',
                headers: { 'content-type': 'application/json' },
                body: JSON.stringify({
                    todoId,
                    description,
                    dueDate: dueDate ?? ''
                })
            });
            if (!res.ok) {
                throw new Error(`apiUpdateTodo failed: ${res.status}`);
            }
            return true;
        },

        async apiDeleteTodo(todoId) {
            const res = await fetch(
                api(`/api/todos/delete?todoId=${encodeURIComponent(todoId)}`),
                {
                    method: 'DELETE'
                }
            );
            if (!res.ok) {
                throw new Error(`apiDeleteTodo failed: ${res.status}`);
            }
            return true;
        },

        async apiClearDone(categoryId) {
            const res = await fetch(
                api(`/api/todos/clear-done?categoryId=${encodeURIComponent(categoryId)}`),
                { method: 'DELETE' }
            );
            if (!res.ok) {
                throw new Error(`apiClearDone failed: ${res.status}`);
            }
            return true;
        }
    };
}
