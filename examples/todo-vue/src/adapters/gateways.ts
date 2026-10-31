import type { TodoClientGateways } from '../generated/todoClient/todoClientGateways.js';
import type { TodoItem } from '../generated/todoClient/todoClientTypes.js';

async function readJson<T>(res: Response): Promise<T> {
    return (await res.json()) as T;
}

export function createGateways(baseUrl = ''): TodoClientGateways {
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

        async apiCreateCategory(categoryId) {
            const res = await fetch(api('/api/category/create'), {
                method: 'POST',
                headers: { 'content-type': 'application/json' },
                body: JSON.stringify({ categoryId })
            });
            if (!res.ok) {
                throw new Error(`apiCreateCategory failed: ${res.status}`);
            }
            return true;
        },

        async apiCreateTodo(description, categoryId) {
            const res = await fetch(api('/api/todos/create'), {
                method: 'POST',
                headers: { 'content-type': 'application/json' },
                body: JSON.stringify({ description, categoryId })
            });
            if (!res.ok) {
                throw new Error(`apiCreateTodo failed: ${res.status}`);
            }
            return true;
        },

        async apiToggleTodo(todoId) {
            const res = await fetch(
                api(`/api/todos/toggle?id=${encodeURIComponent(todoId)}`),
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

        async apiUpdateTodo(todoId, description) {
            const res = await fetch(api('/api/todos/update'), {
                method: 'PUT',
                headers: { 'content-type': 'application/json' },
                body: JSON.stringify({ id: todoId, description })
            });
            if (!res.ok) {
                throw new Error(`apiUpdateTodo failed: ${res.status}`);
            }
            return true;
        },

        async apiDeleteTodo(todoId) {
            const res = await fetch(
                api(`/api/todos/delete?id=${encodeURIComponent(todoId)}`),
                { method: 'DELETE' }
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
