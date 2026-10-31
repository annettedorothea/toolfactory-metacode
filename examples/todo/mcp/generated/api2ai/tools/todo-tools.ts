/**
 * Generated from: todo.api2ai
 * Referenced OpenAPI: ./openapi/todo.openapi.yaml
 */
import { loggingAdapter } from '../../../src/utils/logging-adapter.js';
import * as z from 'zod/v4';


export type GeneratedTool = {
    toolName: string;
    title: string;
    description: string;
    method: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE' | 'HEAD' | 'OPTIONS' | 'TRACE';
    path: string;
    access: 'public' | 'protected';
    hasCheckToolAccess: boolean;
    hasPrepareToolCall: boolean;
    hasAfterToolCall: boolean;
    annotations?: {
        readOnlyHint?: boolean;
        destructiveHint?: boolean;
        idempotentHint?: boolean;
        openWorldHint?: boolean;
    };
};

export const generatedTools: GeneratedTool[] = [
    {
        "toolName": "createCategory",
        "title": "Create a category",
        "description": "Intent:\nCreate a category. categoryId is required.\n        A fresh server already has the category defaultCategory.\n        Optional query uuid sets the internal id of this call. Omit it and the server assigns one.\n\nMCP arguments:\npass uuid as top-level tool arguments; send the request payload in the `body` property. Do not nest path or query parameters under pathParams or query.\n\nMeta:\noperationId: createCategory\n\nRequest body:\nJSON body. Required: categoryId.\n        Example: { \"categoryId\": \"work\" }\n\nExample:\nCreate category work\n\nResponse:\nHTTP 200 with an empty body when the category is created.\n        HTTP 400 when the body is missing.\n\nRuntime: public endpoint — no credential required.",
        "method": "POST",
        "path": "/category/create",
        "access": "public",
        "hasCheckToolAccess": false,
        "hasPrepareToolCall": false,
        "hasAfterToolCall": false,
        "annotations": {
            "destructiveHint": false,
            "openWorldHint": true
        }
    },
    {
        "toolName": "createTodo",
        "title": "Create a todo",
        "description": "Intent:\nCreate a todo in an existing category. description and categoryId are required.\n        The category must already exist, including defaultCategory.\n        Optional query uuid becomes the todo id. Omit it and the server assigns one.\n        Call getAllTodos afterwards to see the todo. This call returns an empty body.\n\nMCP arguments:\npass uuid as top-level tool arguments; send the request payload in the `body` property. Do not nest path or query parameters under pathParams or query.\n\nMeta:\noperationId: createTodo\n\nRequest body:\nJSON body. Required: description, categoryId.\n        Example: { \"description\": \"buy milk\", \"categoryId\": \"work\" }\n\nExample:\nCreate todo buy milk in category work\n\nResponse:\nHTTP 200 with an empty body when the todo is created.\n        HTTP 400 when the category does not exist.\n\nRuntime: public endpoint — no credential required.",
        "method": "POST",
        "path": "/todos/create",
        "access": "public",
        "hasCheckToolAccess": false,
        "hasPrepareToolCall": false,
        "hasAfterToolCall": false,
        "annotations": {
            "destructiveHint": false,
            "openWorldHint": true
        }
    },
    {
        "toolName": "getAllTodos",
        "title": "List todos",
        "description": "Intent:\nList todos of one category. Pass categoryId as a query parameter.\n        The list is ordered by creation time.\n        Each item has id, description, and done.\n\nMCP arguments:\npass categoryId, uuid as top-level tool arguments. Do not nest path or query parameters under pathParams or query.\n\nMeta:\noperationId: getAllTodos\n\nExample:\nList todos in category work\n\nResponse:\nHTTP 200 — JSON object with todoList.\n        Each element has id, description, and done.\n\nRuntime: public endpoint — no credential required.",
        "method": "GET",
        "path": "/todos/all",
        "access": "public",
        "hasCheckToolAccess": false,
        "hasPrepareToolCall": false,
        "hasAfterToolCall": false,
        "annotations": {
            "readOnlyHint": true,
            "idempotentHint": true,
            "openWorldHint": true
        }
    },
    {
        "toolName": "toggleTodo",
        "title": "Toggle a todo",
        "description": "Intent:\nFlip done for one todo. Pass id as a query parameter.\n        A second call flips it back.\n        The todo must already exist.\n\nMCP arguments:\npass id, uuid as top-level tool arguments. Do not nest path or query parameters under pathParams or query.\n\nMeta:\noperationId: toggleTodo\n\nExample:\nToggle todo todo-1\n\nResponse:\nHTTP 200 with an empty body when the todo is toggled.\n        HTTP 400 when the todo does not exist.\n\nRuntime: public endpoint — no credential required.",
        "method": "PUT",
        "path": "/todos/toggle",
        "access": "public",
        "hasCheckToolAccess": false,
        "hasPrepareToolCall": false,
        "hasAfterToolCall": false,
        "annotations": {
            "destructiveHint": true,
            "idempotentHint": false,
            "openWorldHint": true
        }
    },
    {
        "toolName": "toggleAll",
        "title": "Toggle all todos in a category",
        "description": "Intent:\nToggle every todo in a category. Pass categoryId as a query parameter.\n        When any todo is open, every open todo becomes done and done todos stay done.\n        When every todo is done, every todo becomes open.\n        The category must already exist.\n\nMCP arguments:\npass categoryId, uuid as top-level tool arguments. Do not nest path or query parameters under pathParams or query.\n\nMeta:\noperationId: toggleAll\n\nExample:\nToggle all todos in category work\n\nResponse:\nHTTP 200 with an empty body when the category exists.\n        HTTP 400 when the category does not exist.\n\nRuntime: public endpoint — no credential required.",
        "method": "PUT",
        "path": "/todos/toggle-all",
        "access": "public",
        "hasCheckToolAccess": false,
        "hasPrepareToolCall": false,
        "hasAfterToolCall": false,
        "annotations": {
            "destructiveHint": true,
            "idempotentHint": false,
            "openWorldHint": true
        }
    },
    {
        "toolName": "updateTodo",
        "title": "Update a todo description",
        "description": "Intent:\nReplace the description of one todo. id and description are required in the body.\n        Call getAllTodos to see the new description.\n\nMCP arguments:\npass uuid as top-level tool arguments; send the request payload in the `body` property. Do not nest path or query parameters under pathParams or query.\n\nMeta:\noperationId: updateTodo\n\nRequest body:\nJSON body. Required: id, description.\n        Example: { \"id\": \"todo-1\", \"description\": \"buy bread\" }\n\nExample:\nRename todo todo-1 to buy bread\n\nResponse:\nHTTP 200 with an empty body when the call is accepted.\n\nRuntime: public endpoint — no credential required.",
        "method": "PUT",
        "path": "/todos/update",
        "access": "public",
        "hasCheckToolAccess": false,
        "hasPrepareToolCall": false,
        "hasAfterToolCall": false,
        "annotations": {
            "destructiveHint": true,
            "idempotentHint": true,
            "openWorldHint": true
        }
    },
    {
        "toolName": "deleteTodo",
        "title": "Delete a todo",
        "description": "Intent:\nDelete one todo. Pass id as a query parameter.\n        The todo no longer appears in getAllTodos.\n\nMCP arguments:\npass id, uuid as top-level tool arguments. Do not nest path or query parameters under pathParams or query.\n\nMeta:\noperationId: deleteTodo\n\nExample:\nDelete todo todo-1\n\nResponse:\nHTTP 200 with an empty body when the call is accepted.\n\nRuntime: public endpoint — no credential required.",
        "method": "DELETE",
        "path": "/todos/delete",
        "access": "public",
        "hasCheckToolAccess": false,
        "hasPrepareToolCall": false,
        "hasAfterToolCall": false,
        "annotations": {
            "destructiveHint": true,
            "idempotentHint": true,
            "openWorldHint": true
        }
    },
    {
        "toolName": "clearDone",
        "title": "Clear done todos",
        "description": "Intent:\nDelete every done todo in a category. Open todos stay.\n        Pass categoryId as a query parameter.\n        The category must already exist.\n\nMCP arguments:\npass categoryId, uuid as top-level tool arguments. Do not nest path or query parameters under pathParams or query.\n\nMeta:\noperationId: clearDone\n\nExample:\nClear done todos in category work\n\nResponse:\nHTTP 200 with an empty body when the category exists.\n        HTTP 400 when the category does not exist.\n\nRuntime: public endpoint — no credential required.",
        "method": "DELETE",
        "path": "/todos/clear-done",
        "access": "public",
        "hasCheckToolAccess": false,
        "hasPrepareToolCall": false,
        "hasAfterToolCall": false,
        "annotations": {
            "destructiveHint": true,
            "idempotentHint": true,
            "openWorldHint": true
        }
    }
];

export type InvokeOptions = {
    /** MCP tool arguments only (host context is supplied by the MCP host in servers/*). */
    pathParams?: Record<string, string | number | boolean>;
    query?: Record<string, string | number | boolean | ReadonlyArray<string | number | boolean>>;
    headers?: Record<string, string>;
    body?: unknown;
    /** MCP-only args from DSL hookParams — never sent on the HTTP request. */
    hookParams?: Record<string, unknown>;
};

export type ApiHostContext = {
    baseUrl: string;
    credential?: string;
};

export const requiresAuth = false;

export const mcpServerName = "todo-tools";
export const mcpServerVersion = "1.2.2";

export { mcpBuildGeneratedAt } from '../mcp-build-generated-at.js';

export const inputZodByTool = {
    "createCategory": z.object({ "uuid": z.string().describe("Optional query. Id of this call. Omit it and the server assigns one. (type: string) (example: call-1)").optional(), "headers": z.record(z.string(), z.string()).describe("Optional extra headers.").optional(), "body": z.object({ "categoryId": z.string() }).strict().describe("JSON body. Required: categoryId.\n        Example: { \"categoryId\": \"work\" }") }).strict().describe("Arguments for invoking the generated HTTP wrapper."),
    "createTodo": z.object({ "uuid": z.string().describe("Optional query. When set, this value is the todo id. (type: string) (example: todo-1)").optional(), "headers": z.record(z.string(), z.string()).describe("Optional extra headers.").optional(), "body": z.object({ "description": z.string(), "categoryId": z.string() }).strict().describe("JSON body. Required: description, categoryId.\n        Example: { \"description\": \"buy milk\", \"categoryId\": \"work\" }") }).strict().describe("Arguments for invoking the generated HTTP wrapper."),
    "getAllTodos": z.object({ "categoryId": z.string().describe("Query filter. Category whose todos are returned. (type: string) (example: work)").optional(), "uuid": z.string().describe("Optional query. Id of this read. Omit it and the server assigns one. (type: string) (example: call-1)").optional(), "headers": z.record(z.string(), z.string()).describe("Optional extra headers.").optional(), "body": z.record(z.string(), z.union([z.string(), z.number(), z.boolean()])).describe("Request body JSON if applicable.").optional() }).strict().describe("Arguments for invoking the generated HTTP wrapper."),
    "toggleTodo": z.object({ "id": z.string().describe("Query. Id of the todo to toggle. (type: string) (example: todo-1)"), "uuid": z.string().describe("Optional query. Id of this call. (type: string) (example: call-1)").optional(), "headers": z.record(z.string(), z.string()).describe("Optional extra headers.").optional(), "body": z.record(z.string(), z.union([z.string(), z.number(), z.boolean()])).describe("Request body JSON if applicable.").optional() }).strict().describe("Arguments for invoking the generated HTTP wrapper."),
    "toggleAll": z.object({ "categoryId": z.string().describe("Query. Category whose todos are toggled. (type: string) (example: work)").optional(), "uuid": z.string().describe("Optional query. Id of this call. (type: string) (example: call-1)").optional(), "headers": z.record(z.string(), z.string()).describe("Optional extra headers.").optional(), "body": z.record(z.string(), z.union([z.string(), z.number(), z.boolean()])).describe("Request body JSON if applicable.").optional() }).strict().describe("Arguments for invoking the generated HTTP wrapper."),
    "updateTodo": z.object({ "uuid": z.string().describe("Optional query. Id of this call. (type: string) (example: call-1)").optional(), "headers": z.record(z.string(), z.string()).describe("Optional extra headers.").optional(), "body": z.object({ "id": z.string(), "description": z.string() }).strict().describe("JSON body. Required: id, description.\n        Example: { \"id\": \"todo-1\", \"description\": \"buy bread\" }") }).strict().describe("Arguments for invoking the generated HTTP wrapper."),
    "deleteTodo": z.object({ "id": z.string().describe("Query. Id of the todo to delete. (type: string) (example: todo-1)"), "uuid": z.string().describe("Optional query. Id of this call. (type: string) (example: call-1)").optional(), "headers": z.record(z.string(), z.string()).describe("Optional extra headers.").optional(), "body": z.record(z.string(), z.union([z.string(), z.number(), z.boolean()])).describe("Request body JSON if applicable.").optional() }).strict().describe("Arguments for invoking the generated HTTP wrapper."),
    "clearDone": z.object({ "categoryId": z.string().describe("Query. Category whose done todos are deleted. (type: string) (example: work)").optional(), "uuid": z.string().describe("Optional query. Id of this call. (type: string) (example: call-1)").optional(), "headers": z.record(z.string(), z.string()).describe("Optional extra headers.").optional(), "body": z.record(z.string(), z.union([z.string(), z.number(), z.boolean()])).describe("Request body JSON if applicable.").optional() }).strict().describe("Arguments for invoking the generated HTTP wrapper.")
};

const invokeParamBucketsByTool = {
    "createCategory": {
        "pathParams": [],
        "query": [
            "uuid"
        ],
        "headers": [],
        "arrayQuery": [],
        "hookParams": []
    },
    "createTodo": {
        "pathParams": [],
        "query": [
            "uuid"
        ],
        "headers": [],
        "arrayQuery": [],
        "hookParams": []
    },
    "getAllTodos": {
        "pathParams": [],
        "query": [
            "categoryId",
            "uuid"
        ],
        "headers": [],
        "arrayQuery": [],
        "hookParams": []
    },
    "toggleTodo": {
        "pathParams": [],
        "query": [
            "id",
            "uuid"
        ],
        "headers": [],
        "arrayQuery": [],
        "hookParams": []
    },
    "toggleAll": {
        "pathParams": [],
        "query": [
            "categoryId",
            "uuid"
        ],
        "headers": [],
        "arrayQuery": [],
        "hookParams": []
    },
    "updateTodo": {
        "pathParams": [],
        "query": [
            "uuid"
        ],
        "headers": [],
        "arrayQuery": [],
        "hookParams": []
    },
    "deleteTodo": {
        "pathParams": [],
        "query": [
            "id",
            "uuid"
        ],
        "headers": [],
        "arrayQuery": [],
        "hookParams": []
    },
    "clearDone": {
        "pathParams": [],
        "query": [
            "categoryId",
            "uuid"
        ],
        "headers": [],
        "arrayQuery": [],
        "hookParams": []
    }
};

function splitInvokeQueryArrayValue(value: string): ReadonlyArray<string | number | boolean> {
    return value
        .split(',')
        .map((part) => part.trim())
        .filter((part) => part.length > 0);
}

function prepareQueryBucket(toolName: string, bucket: InvokeOptions['query']): InvokeOptions['query'] {
    if (!bucket) {
        return undefined;
    }
    const arrayQueryKeys = new Set(
        (invokeParamBucketsByTool as Record<string, { arrayQuery?: string[] }>)[toolName]?.arrayQuery ?? []
    );
    const out: Record<string, string | number | boolean | ReadonlyArray<string | number | boolean>> = {};
    for (const [key, value] of Object.entries(bucket)) {
        if (value === undefined || value === null) {
            continue;
        }
        if (arrayQueryKeys.has(key) && typeof value === 'string') {
            out[key] = splitInvokeQueryArrayValue(value);
            continue;
        }
        out[key] = value as string | number | boolean | ReadonlyArray<string | number | boolean>;
    }
    return Object.keys(out).length > 0 ? out : undefined;
}

function omitNullishPathParams(
    bucket: Record<string, string | number | boolean> | undefined
): Record<string, string | number | boolean> | undefined {
    if (!bucket) {
        return undefined;
    }
    const out: Record<string, string | number | boolean> = {};
    for (const [key, value] of Object.entries(bucket)) {
        if (value === undefined || value === null) {
            continue;
        }
        out[key] = value;
    }
    return Object.keys(out).length > 0 ? out : undefined;
}

function isInvokeQueryBucketValue(value: unknown): value is Record<string, unknown> {
    return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function normalizeInvokeOptions(toolName: string, options: InvokeOptions): InvokeOptions {
    const buckets = (invokeParamBucketsByTool as Record<
        string,
        {
            pathParams?: string[];
            query?: string[];
            headers?: string[];
            arrayQuery?: string[];
            hookParams?: string[];
        }
    >)[toolName];
    if (!buckets) {
        return options;
    }
    const pathKeys = buckets.pathParams ?? [];
    const queryKeys = buckets.query ?? [];
    const headerKeys = buckets.headers ?? [];
    const hookKeys = buckets.hookParams ?? [];
    const arrayQueryKeys = new Set(buckets.arrayQuery ?? []);
    const hookKeySet = new Set(hookKeys);
    const knownFlatKeys = new Set([...pathKeys, ...queryKeys, ...headerKeys, ...hookKeys]);
    const collectHookParams = (): Record<string, unknown> | undefined => {
        const fromBag: Record<string, unknown> =
            options.hookParams && typeof options.hookParams === 'object' && !Array.isArray(options.hookParams)
                ? { ...options.hookParams }
                : {};
        for (const key of hookKeys) {
            if (Object.prototype.hasOwnProperty.call(options, key) && options[key as keyof InvokeOptions] != null) {
                fromBag[key] = (options as Record<string, unknown>)[key];
            }
        }
        return Object.keys(fromBag).length > 0 ? fromBag : undefined;
    };
    const hasTopLevelFlatParam = Object.keys(options).some((key) => {
        if (key === 'body' || key === 'pathParams' || key === 'headers' || key === 'hookParams') {
            return false;
        }
        if (key === 'query') {
            return queryKeys.includes('query') && !isInvokeQueryBucketValue(options.query);
        }
        return knownFlatKeys.has(key);
    });
    if (!hasTopLevelFlatParam) {
        const hookBag = collectHookParams();
        return {
            ...options,
            pathParams: omitNullishPathParams(options.pathParams),
            query: prepareQueryBucket(
                toolName,
                isInvokeQueryBucketValue(options.query) ? options.query : undefined
            ),
            ...(hookBag ? { hookParams: hookBag } : {})
        };
    }

    const pathParams: Record<string, string | number | boolean> = { ...(options.pathParams ?? {}) };
    const query: Record<string, string | number | boolean | ReadonlyArray<string | number | boolean>> =
        isInvokeQueryBucketValue(options.query)
            ? { ...(options.query as Record<string, string | number | boolean | ReadonlyArray<string | number | boolean>>) }
            : {};
    const headers: Record<string, string> =
        options.headers && typeof options.headers === 'object' ? { ...options.headers } : {};
    const hookParams: Record<string, unknown> =
        options.hookParams && typeof options.hookParams === 'object' && !Array.isArray(options.hookParams)
            ? { ...options.hookParams }
            : {};

    for (const [key, value] of Object.entries(options)) {
        if (value === undefined || value === null) {
            continue;
        }
        if (key === 'body' || key === 'pathParams' || key === 'hookParams') {
            continue;
        }
        if (key === 'query') {
            if (queryKeys.includes('query') && !isInvokeQueryBucketValue(value)) {
                if (arrayQueryKeys.has(key) && typeof value === 'string') {
                    query[key] = splitInvokeQueryArrayValue(value);
                } else {
                    query[key] = value as string | number | boolean | ReadonlyArray<string | number | boolean>;
                }
            }
            continue;
        }
        if (key === 'headers') {
            if (headerKeys.length === 0 && typeof value === 'object' && !Array.isArray(value)) {
                Object.assign(headers, value as Record<string, string>);
            }
            continue;
        }
        if (hookKeySet.has(key)) {
            hookParams[key] = value;
            continue;
        }
        if (pathKeys.includes(key)) {
            pathParams[key] = value as string | number | boolean;
        } else if (queryKeys.includes(key)) {
            if (arrayQueryKeys.has(key) && typeof value === 'string') {
                query[key] = splitInvokeQueryArrayValue(value);
            } else {
                query[key] = value as string | number | boolean | ReadonlyArray<string | number | boolean>;
            }
        } else if (headerKeys.includes(key)) {
            headers[key] = String(value);
        }
    }

    return {
        pathParams: omitNullishPathParams(pathParams),
        query: prepareQueryBucket(toolName, query),
        headers: Object.keys(headers).length > 0 ? headers : undefined,
        body: options.body,
        ...(Object.keys(hookParams).length > 0 ? { hookParams } : {})
    };
}
const queryParamSerializationByTool = {
    "createCategory": {
        "uuid": {
            "style": "form",
            "explode": true
        }
    },
    "createTodo": {
        "uuid": {
            "style": "form",
            "explode": true
        }
    },
    "getAllTodos": {
        "categoryId": {
            "style": "form",
            "explode": true
        },
        "uuid": {
            "style": "form",
            "explode": true
        }
    },
    "toggleTodo": {
        "id": {
            "style": "form",
            "explode": true
        },
        "uuid": {
            "style": "form",
            "explode": true
        }
    },
    "toggleAll": {
        "categoryId": {
            "style": "form",
            "explode": true
        },
        "uuid": {
            "style": "form",
            "explode": true
        }
    },
    "updateTodo": {
        "uuid": {
            "style": "form",
            "explode": true
        }
    },
    "deleteTodo": {
        "id": {
            "style": "form",
            "explode": true
        },
        "uuid": {
            "style": "form",
            "explode": true
        }
    },
    "clearDone": {
        "categoryId": {
            "style": "form",
            "explode": true
        },
        "uuid": {
            "style": "form",
            "explode": true
        }
    }
};
const queryParamWireNamesByTool = {
    "createCategory": {},
    "createTodo": {},
    "getAllTodos": {},
    "toggleTodo": {},
    "toggleAll": {},
    "updateTodo": {},
    "deleteTodo": {},
    "clearDone": {}
};
const pathParamWireNamesByTool = {
    "createCategory": {},
    "createTodo": {},
    "getAllTodos": {},
    "toggleTodo": {},
    "toggleAll": {},
    "updateTodo": {},
    "deleteTodo": {},
    "clearDone": {}
};
const headerParamWireNamesByTool = {
    "createCategory": {},
    "createTodo": {},
    "getAllTodos": {},
    "toggleTodo": {},
    "toggleAll": {},
    "updateTodo": {},
    "deleteTodo": {},
    "clearDone": {}
};

function appendSerializedQueryParams(
    searchParams: URLSearchParams,
    toolName: string,
    query: InvokeOptions['query']
): void {
    if (!query) {
        return;
    }
    const hintsByParam: Record<string, { style?: string; explode?: boolean }> = (queryParamSerializationByTool as Record<string, Record<string, { style?: string; explode?: boolean }>>)[toolName] ?? {};
    const wireNames: Record<string, string> = (queryParamWireNamesByTool as Record<string, Record<string, string>>)[toolName] ?? {};
    for (const [key, value] of Object.entries(query)) {
        if (value === undefined || value === null) {
            continue;
        }
        const wireKey = wireNames[key] ?? key;
        if (Array.isArray(value)) {
            const hint = hintsByParam[key];
            const style = hint && hint.style ? hint.style : 'form';
            const explode = hint && typeof hint.explode === 'boolean' ? hint.explode : true;
            if (style !== 'form') {
                throw new Error(
                    'invokeTool: query array param "' +
                        key +
                        '" uses OpenAPI style "' +
                        style +
                        '"; only style "form" is supported for arrays.'
                );
            }
            const parts: string[] = [];
            for (const element of value) {
                if (element === undefined || element === null) {
                    continue;
                }
                parts.push(String(element));
            }
            if (parts.length === 0) {
                continue;
            }
            if (explode) {
                for (const p of parts) {
                    searchParams.append(wireKey, p);
                }
            } else {
                searchParams.set(wireKey, parts.join(','));
            }
            continue;
        }
        searchParams.set(wireKey, String(value));
    }
}

async function performToolHttpRequest(
    url: URL,
    init: { method: string; headers: Record<string, string>; body?: string }
): Promise<Response> {
    if (init.method !== 'TRACE') {
        return fetch(url, init as RequestInit);
    }
    const client = url.protocol === 'https:' ? await import('node:https') : await import('node:http');
    return new Promise((resolve, reject) => {
        const req = client.request(
            {
                protocol: url.protocol,
                hostname: url.hostname,
                port: url.port || undefined,
                path: url.pathname + url.search,
                method: 'TRACE',
                headers: init.headers
            },
            (res) => {
                const chunks: Buffer[] = [];
                res.on('data', (chunk: Buffer) => chunks.push(chunk));
                res.on('end', () => {
                    const responseHeaders = new Headers();
                    for (const [name, value] of Object.entries(res.headers)) {
                        if (value === undefined) {
                            continue;
                        }
                        if (Array.isArray(value)) {
                            for (const entry of value) {
                                responseHeaders.append(name, entry);
                            }
                        } else {
                            responseHeaders.set(name, value);
                        }
                    }
                    resolve(
                        new Response(Buffer.concat(chunks), {
                            status: res.statusCode ?? 500,
                            headers: responseHeaders
                        })
                    );
                });
            }
        );
        req.on('error', reject);
        if (init.body) {
            req.write(init.body);
        }
        req.end();
    });
}
const HTTP_SUCCESS_BODY_MAX_BYTES_DEFAULT = 5242880;

function resolveHttpSuccessBodyMaxBytes(): number {
    const raw = process.env.TOOLFACTORY_HTTP_BODY_MAX_BYTES;
    if (raw === undefined || raw.trim().length === 0) {
        return HTTP_SUCCESS_BODY_MAX_BYTES_DEFAULT;
    }
    const parsed = Number(raw.trim());
    if (!Number.isFinite(parsed) || parsed <= 0 || !Number.isInteger(parsed)) {
        return HTTP_SUCCESS_BODY_MAX_BYTES_DEFAULT;
    }
    return parsed;
}

function parseMimeType(contentTypeHeader: string): string {
    const raw = contentTypeHeader.split(';')[0]?.trim().toLowerCase() ?? '';
    return raw;
}

function isJsonMimeType(mime: string): boolean {
    return mime === 'application/json' || mime.endsWith('+json');
}

function isTextualMimeType(mime: string): boolean {
    if (!mime) {
        return false;
    }
    if (mime.startsWith('text/')) {
        return true;
    }
    return (
        mime === 'application/xml' ||
        mime === 'application/javascript' ||
        mime === 'application/xhtml+xml' ||
        mime === 'application/x-www-form-urlencoded'
    );
}

function parseFilenameFromContentDisposition(header: string | null): string | undefined {
    if (!header) {
        return undefined;
    }
    const star = /filename\*=(?:UTF-8''|utf-8'')([^;]+)/i.exec(header);
    if (star?.[1]) {
        try {
            return decodeURIComponent(star[1].trim().replace(/^["']|["']$/g, ''));
        } catch {
            return star[1].trim().replace(/^["']|["']$/g, '');
        }
    }
    const plain = /filename=(["']?)([^"';]+)\1/i.exec(header);
    if (plain?.[2]) {
        return plain[2].trim();
    }
    return undefined;
}

function assertBodyWithinLimit(byteLength: number, toolLabel: string, maxBytes: number): void {
    if (byteLength > maxBytes) {
        throw new Error(
            'HTTP response body for ' +
                toolLabel +
                ' is ' +
                byteLength +
                ' bytes; maximum allowed is ' +
                maxBytes +
                ' bytes.'
        );
    }
}

async function decodeHttpSuccessResponse(response: Response, method: string, toolLabel: string): Promise<unknown> {
    const maxBytes = resolveHttpSuccessBodyMaxBytes();
    const contentLengthHeader = response.headers.get('content-length');
    if (contentLengthHeader) {
        const declared = Number(contentLengthHeader);
        if (Number.isFinite(declared) && declared > maxBytes) {
            assertBodyWithinLimit(declared, toolLabel, maxBytes);
        }
    }

    if (response.status === 204 || method === 'HEAD') {
        return { kind: 'empty', status: response.status };
    }
    if (contentLengthHeader === '0') {
        return { kind: 'empty', status: response.status };
    }

    const mime = parseMimeType(response.headers.get('content-type') ?? '');

    if (isJsonMimeType(mime)) {
        const text = await response.text();
        assertBodyWithinLimit(Buffer.byteLength(text, 'utf8'), toolLabel, maxBytes);
        if (text.trim().length === 0) {
            return { kind: 'empty', status: response.status };
        }
        return JSON.parse(text) as unknown;
    }

    if (isTextualMimeType(mime)) {
        const text = await response.text();
        assertBodyWithinLimit(Buffer.byteLength(text, 'utf8'), toolLabel, maxBytes);
        if (text.trim().length === 0) {
            return { kind: 'empty', status: response.status };
        }
        return text;
    }

    const buffer = Buffer.from(await response.arrayBuffer());
    assertBodyWithinLimit(buffer.byteLength, toolLabel, maxBytes);
    if (buffer.byteLength === 0) {
        return { kind: 'empty', status: response.status };
    }
    const filename = parseFilenameFromContentDisposition(response.headers.get('content-disposition'));
    const envelope: {
        kind: 'binary';
        encoding: 'base64';
        contentType: string;
        byteLength: number;
        data: string;
        filename?: string;
    } = {
        kind: 'binary',
        encoding: 'base64',
        contentType: mime || 'application/octet-stream',
        byteLength: buffer.byteLength,
        data: buffer.toString('base64')
    };
    if (filename) {
        envelope.filename = filename;
    }
    return envelope;
}

export async function invokeTool(
    toolName: string,
    options: InvokeOptions = {},
    hostContext?: ApiHostContext
): Promise<unknown> {
    const tool = generatedTools.find((t) => t.toolName === toolName);
    if (!tool) {
        throw new Error('Unknown tool: ' + toolName);
    }
    loggingAdapter.debug('invokeTool', { toolName, method: tool.method, path: tool.path });
    const optionsResolved = normalizeInvokeOptions(toolName, options);

    if (hostContext === undefined) {
        throw new Error(
            'invokeTool requires hostContext from the MCP host (servers/*-mcp-server).'
        );
    }
    const host = hostContext as ApiHostContext;
    const { baseUrl } = host;
    const normalizedBaseUrl = baseUrl.endsWith('/') ? baseUrl.slice(0, -1) : baseUrl;
    const pathParams = { ...(optionsResolved.pathParams ?? {}) };
    const pathWireNames: Record<string, string> = (pathParamWireNamesByTool as Record<string, Record<string, string>>)[tool.toolName] ?? {};
    let resolvedPath = tool.path;
    for (const [key, value] of Object.entries(pathParams)) {
        const wireKey = pathWireNames[key] ?? key;
        resolvedPath = resolvedPath.split('{' + wireKey + '}').join(encodeURIComponent(String(value)));
    }

    const url = new URL(normalizedBaseUrl + resolvedPath);
    appendSerializedQueryParams(url.searchParams, tool.toolName, optionsResolved.query);
    const headerWireNames: Record<string, string> = (headerParamWireNamesByTool as Record<string, Record<string, string>>)[tool.toolName] ?? {};
    const requestHeaders: Record<string, string> = {
        'content-type': 'application/json'
    };
    if (optionsResolved.headers) {
        for (const [key, value] of Object.entries(optionsResolved.headers)) {
            const wireKey = headerWireNames[key] ?? key;
            requestHeaders[wireKey] = value;
        }
    }

    const requestInit: Record<string, unknown> = {
        method: tool.method,
        headers: requestHeaders
    };

    if (optionsResolved.body !== undefined && tool.method !== 'GET' && tool.method !== 'HEAD') {
        requestInit.body = JSON.stringify(optionsResolved.body);
    }

    const response = await performToolHttpRequest(url, {
        method: tool.method,
        headers: requestHeaders as Record<string, string>,
        body: typeof requestInit.body === 'string' ? requestInit.body : undefined
    });
    if (!response.ok) {
        const retryAfter = response.headers.get('retry-after');
        let bodySnippet = '';
        try {
            const t = await response.text();
            bodySnippet = t.length > 512 ? t.slice(0, 512) + '...' : t;
        } catch {
            /* ignore unreadable error body */
        }
        let msg = 'HTTP ' + response.status + ' while invoking ' + tool.toolName + '.';
        if (response.status === 401) {
            msg += ' Unauthorized.';
            if (tool.access === 'protected') {
                msg += ' The API may require authentication.';
            }
        } else if (response.status === 403) {
            msg += ' Forbidden: insufficient permission for this request.';
        } else if (response.status === 429) {
            msg += ' Too Many Requests (rate limited).';
            if (retryAfter) {
                msg += ' Retry-After: ' + retryAfter + ' (seconds or HTTP-date per server).';
            } else {
                msg += ' Wait before retrying.';
            }
        }
        if (bodySnippet) {
            msg += ' Response body: ' + bodySnippet;
        }
        loggingAdapter.error(msg, { toolName: tool.toolName, status: response.status });
        throw new Error(msg);
    }

    return decodeHttpSuccessResponse(response, tool.method, tool.toolName);
}
