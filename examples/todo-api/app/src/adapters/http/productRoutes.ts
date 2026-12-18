import type http from 'node:http';
import type { TodoApi } from '../../generated/todo/todoApi.js';
import type { TodoSqlite } from '../sqlite/todoDb.js';
import { callOptions, readJsonBody, sendEmpty, sendJson, sendText } from './httpKit.js';
import { PRODUCT_OPERATIONS, type HttpMethod } from './productContract.js';

export type ProductRouteCtx = {
    todo: TodoApi;
    sqlite: TodoSqlite;
    req: http.IncomingMessage;
    res: http.ServerResponse;
    url: URL;
};

export type ProductRoute = {
    method: HttpMethod;
    path: string;
    operationId: string;
    handler: (ctx: ProductRouteCtx) => Promise<void>;
};

type HandlerMap = Record<string, (ctx: ProductRouteCtx) => Promise<void>>;

const handlers: HandlerMap = {
    async getAllCategories({ todo, res }) {
        const result = await todo.getAllCategories({});
        sendJson(res, 200, { categories: result.categories });
    },

    async createCategory({ todo, req, res, url }) {
        const parsed = await readJsonBody<{ name?: string }>(req, res);
        if (!parsed.ok) {
            return;
        }
        const { name } = parsed.body;
        if (typeof name !== 'string' || name.length === 0) {
            sendText(res, 400, 'payload must not be null');
            return;
        }
        const result = await todo.createCategory({ name }, callOptions(url, req));
        sendJson(res, 200, result);
    },

    async updateCategory({ todo, req, res, url }) {
        const parsed = await readJsonBody<{ categoryId?: string; name?: string }>(req, res);
        if (!parsed.ok) {
            return;
        }
        const { categoryId, name } = parsed.body;
        if (typeof categoryId !== 'string' || typeof name !== 'string' || name.length === 0) {
            sendText(res, 400, 'payload must not be null');
            return;
        }
        const result = await todo.updateCategory({ categoryId, name }, callOptions(url, req));
        sendJson(res, 200, result);
    },

    async deleteCategory({ todo, req, res, url }) {
        const categoryId = url.searchParams.get('categoryId');
        if (typeof categoryId !== 'string' || categoryId.length === 0) {
            sendText(res, 400, 'payload must not be null');
            return;
        }
        await todo.deleteCategory({ categoryId }, callOptions(url, req));
        sendEmpty(res);
    },

    async createTodo({ todo, req, res, url }) {
        const parsed = await readJsonBody<{
            description?: string;
            categoryId?: string;
            dueDate?: string | null;
            assignee?: string | null;
        }>(req, res);
        if (!parsed.ok) {
            return;
        }
        const { description, categoryId, dueDate, assignee } = parsed.body;
        if (typeof description !== 'string' || typeof categoryId !== 'string') {
            sendText(res, 400, 'payload must not be null');
            return;
        }
        const due = typeof dueDate === 'string' && dueDate.length > 0 ? dueDate : undefined;
        const who = typeof assignee === 'string' && assignee.length > 0 ? assignee : undefined;
        const result = await todo.createTodo(
            { description, categoryId, dueDate: due, assignee: who },
            callOptions(url, req)
        );
        sendJson(res, 200, result);
    },

    async getAllTodos({ todo, sqlite, res, url }) {
        const categoryId = url.searchParams.get('categoryId') ?? '';
        if (!(await sqlite.lookups.hasCategory(categoryId))) {
            sendJson(res, 200, { todoList: null });
            return;
        }
        const result = await todo.getAllTodos({ categoryId });
        sendJson(res, 200, { todoList: result.todoList });
    },

    async toggleTodo({ todo, res, url }) {
        const todoId = url.searchParams.get('todoId');
        if (typeof todoId !== 'string' || todoId.length === 0) {
            sendText(res, 400, 'payload must not be null');
            return;
        }
        const result = await todo.toggleTodo({ todoId });
        sendJson(res, 200, result);
    },

    async toggleAll({ todo, res, url }) {
        const categoryId = url.searchParams.get('categoryId') ?? '';
        await todo.toggleAll({ categoryId });
        sendEmpty(res);
    },

    async updateTodo({ todo, req, res }) {
        const parsed = await readJsonBody<{
            todoId?: string;
            description?: string;
            dueDate?: string | null;
        }>(req, res);
        if (!parsed.ok) {
            return;
        }
        const { todoId, description, dueDate } = parsed.body;
        if (typeof todoId !== 'string' || typeof description !== 'string') {
            sendText(res, 400, 'payload must not be null');
            return;
        }
        const due = !Object.prototype.hasOwnProperty.call(parsed.body, 'dueDate')
            ? undefined
            : typeof dueDate === 'string' && dueDate.length > 0
              ? dueDate
              : '';
        await todo.updateTodo({ todoId, description, dueDate: due });
        sendEmpty(res);
    },

    async deleteTodo({ todo, res, url }) {
        const todoId = url.searchParams.get('todoId');
        if (typeof todoId !== 'string' || todoId.length === 0) {
            sendText(res, 400, 'payload must not be null');
            return;
        }
        await todo.deleteTodo({ todoId });
        sendEmpty(res);
    },

    async clearDone({ todo, res, url }) {
        const categoryId = url.searchParams.get('categoryId') ?? '';
        await todo.clearDone({ categoryId });
        sendEmpty(res);
    },

    async getUserNames({ todo, res }) {
        const result = await todo.getUserNames({});
        sendJson(res, 200, result);
    }
};

export function createProductRoutes(): ProductRoute[] {
    return PRODUCT_OPERATIONS.map((op) => {
        const handler = handlers[op.operationId];
        if (!handler) {
            throw new Error(`Missing handler for operation ${op.operationId}`);
        }
        return {
            method: op.method,
            path: op.path,
            operationId: op.operationId,
            handler
        };
    });
}

export function productRouteKey(method: string, path: string): string {
    return `${method} ${path}`;
}

export function buildProductRouteMap(routes: ProductRoute[]): Map<string, ProductRoute> {
    const map = new Map<string, ProductRoute>();
    for (const route of routes) {
        map.set(productRouteKey(route.method, route.path), route);
    }
    return map;
}
