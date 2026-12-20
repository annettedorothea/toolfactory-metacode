import type http from 'node:http';
import type { TodoApi } from '../todo/todoApi.js';
import { callOptions, readJsonBody, sendEmpty, sendJson } from '../../adapters/http/httpKit.js';

export type ProductHttpApis = {
    todo: TodoApi;
};

type ProductHttpCtx = {
    apis: ProductHttpApis;
    req: http.IncomingMessage;
    res: http.ServerResponse;
    url: URL;
};

export async function handleProductHttp(ctx: ProductHttpCtx & { method: string; pathname: string }): Promise<boolean> {
    switch (`${ctx.method} ${ctx.pathname}`) {
        case "GET /api/categories": {
            const result = await ctx.apis.todo.getAllCategories({} as Parameters<ProductHttpApis["todo"]["getAllCategories"]>[0], callOptions(ctx.url, ctx.req));
            sendJson(ctx.res, 200, result);
            return true;
        }
        case "POST /api/category/create": {
            const parsed = await readJsonBody<Record<string, unknown>>(ctx.req, ctx.res);
            if (!parsed.ok) {
                return true;
            }
            const result = await ctx.apis.todo.createCategory({
                name: parsed.body["name"]
            } as Parameters<ProductHttpApis["todo"]["createCategory"]>[0], callOptions(ctx.url, ctx.req));
            sendJson(ctx.res, 200, result);
            return true;
        }
        case "PUT /api/category/update": {
            const parsed = await readJsonBody<Record<string, unknown>>(ctx.req, ctx.res);
            if (!parsed.ok) {
                return true;
            }
            const result = await ctx.apis.todo.updateCategory({
                categoryId: parsed.body["categoryId"],
                name: parsed.body["name"]
            } as Parameters<ProductHttpApis["todo"]["updateCategory"]>[0], callOptions(ctx.url, ctx.req));
            sendJson(ctx.res, 200, result);
            return true;
        }
        case "DELETE /api/category/delete": {
            await ctx.apis.todo.deleteCategory({
                categoryId: ctx.url.searchParams.get("categoryId") ?? ''
            } as Parameters<ProductHttpApis["todo"]["deleteCategory"]>[0], callOptions(ctx.url, ctx.req));
            sendEmpty(ctx.res);
            return true;
        }
        case "POST /api/todos/create": {
            const parsed = await readJsonBody<Record<string, unknown>>(ctx.req, ctx.res);
            if (!parsed.ok) {
                return true;
            }
            const result = await ctx.apis.todo.createTodo({
                description: parsed.body["description"],
                categoryId: parsed.body["categoryId"],
                dueDate: parsed.body["dueDate"],
                assignee: parsed.body["assignee"]
            } as Parameters<ProductHttpApis["todo"]["createTodo"]>[0], callOptions(ctx.url, ctx.req));
            sendJson(ctx.res, 200, result);
            return true;
        }
        case "GET /api/todos/all": {
            const result = await ctx.apis.todo.getAllTodos({
                categoryId: ctx.url.searchParams.get("categoryId") ?? ''
            } as Parameters<ProductHttpApis["todo"]["getAllTodos"]>[0], callOptions(ctx.url, ctx.req));
            sendJson(ctx.res, 200, result);
            return true;
        }
        case "PUT /api/todos/toggle": {
            const result = await ctx.apis.todo.toggleTodo({
                todoId: ctx.url.searchParams.get("todoId") ?? ''
            } as Parameters<ProductHttpApis["todo"]["toggleTodo"]>[0], callOptions(ctx.url, ctx.req));
            sendJson(ctx.res, 200, result);
            return true;
        }
        case "PUT /api/todos/toggle-all": {
            await ctx.apis.todo.toggleAll({
                categoryId: ctx.url.searchParams.get("categoryId") ?? ''
            } as Parameters<ProductHttpApis["todo"]["toggleAll"]>[0], callOptions(ctx.url, ctx.req));
            sendEmpty(ctx.res);
            return true;
        }
        case "PUT /api/todos/update": {
            const parsed = await readJsonBody<Record<string, unknown>>(ctx.req, ctx.res);
            if (!parsed.ok) {
                return true;
            }
            await ctx.apis.todo.updateTodo({
                todoId: parsed.body["todoId"],
                description: parsed.body["description"],
                dueDate: parsed.body["dueDate"]
            } as Parameters<ProductHttpApis["todo"]["updateTodo"]>[0], callOptions(ctx.url, ctx.req));
            sendEmpty(ctx.res);
            return true;
        }
        case "DELETE /api/todos/delete": {
            await ctx.apis.todo.deleteTodo({
                todoId: ctx.url.searchParams.get("todoId") ?? ''
            } as Parameters<ProductHttpApis["todo"]["deleteTodo"]>[0], callOptions(ctx.url, ctx.req));
            sendEmpty(ctx.res);
            return true;
        }
        case "DELETE /api/todos/clear-done": {
            await ctx.apis.todo.clearDone({
                categoryId: ctx.url.searchParams.get("categoryId") ?? ''
            } as Parameters<ProductHttpApis["todo"]["clearDone"]>[0], callOptions(ctx.url, ctx.req));
            sendEmpty(ctx.res);
            return true;
        }
        case "GET /api/users/names": {
            const result = await ctx.apis.todo.getUserNames({} as Parameters<ProductHttpApis["todo"]["getUserNames"]>[0], callOptions(ctx.url, ctx.req));
            sendJson(ctx.res, 200, result);
            return true;
        }
        default:
            return false;
    }
}
