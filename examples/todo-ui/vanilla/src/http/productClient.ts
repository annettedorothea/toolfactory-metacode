export type Category = {
    categoryId: string
    name: string
};

export type Todo = {
    id: string
    description: string
    done: boolean
    createdDateTime: string
    updatedDateTime?: string
    dueDate?: string
    assignee?: string
    categoryId: string
};

export type TodoItem = {
    id: string
    description: string
    done: boolean
    createdDateTime: string
    dueDate?: string
    assignee?: string
    dueStatus: string
};

export class ProductHttpError extends Error {
    readonly status: number;

    constructor(status: number, message: string) {
        super(message);
        this.name = 'ProductHttpError';
        this.status = status;
    }
}

export type ProductClientOptions = {
    baseUrl?: string;
    credential?: string;
    fetch?: typeof fetch;
};

export type ProductClient = {
    todoGetAllCategories(): Promise<{ categories: Category[] }>;
    todoCreateCategory(params: { name: string }): Promise<{ category: Category }>;
    todoUpdateCategory(params: { categoryId: string; name: string }): Promise<{ category: Category }>;
    todoDeleteCategory(params: { categoryId: string }): Promise<void>;
    todoCreateTodo(params: { description: string; categoryId: string; dueDate?: string; assignee?: string }): Promise<{ todo: Todo }>;
    todoGetAllTodos(params: { categoryId: string }): Promise<{ todoList: TodoItem[] }>;
    todoToggleTodo(params: { todoId: string }): Promise<{ todo: Todo }>;
    todoToggleAll(params: { categoryId: string }): Promise<void>;
    todoUpdateTodo(params: { todoId: string; description: string; dueDate?: string }): Promise<void>;
    todoDeleteTodo(params: { todoId: string }): Promise<void>;
    todoClearDone(params: { categoryId: string }): Promise<void>;
    todoGetUserNames(): Promise<{ names: string[] }>;
};

export function createProductClient(options: ProductClientOptions = {}): ProductClient {
    const baseUrl = options.baseUrl ?? '';
    const doFetch = options.fetch ?? fetch;

    async function request<T>(
        method: string,
        httpPath: string,
        init: {
            query?: Record<string, string | undefined>;
            body?: Record<string, unknown>;
            authBearer?: boolean;
            parseJson: boolean;
        }
    ): Promise<T> {
        const url = requestUrl(baseUrl, httpPath, init.query);
        const headers: Record<string, string> = {};
        if (init.body !== undefined) {
            headers['content-type'] = 'application/json';
        }
        if (init.authBearer && options.credential !== undefined && options.credential.length > 0) {
            headers.authorization = `Bearer ${options.credential}`;
        }
        const res = await doFetch(url, {
            method,
            headers,
            body: init.body === undefined ? undefined : JSON.stringify(init.body)
        });
        if (!res.ok) {
            const text = (await res.text()).trim();
            throw new ProductHttpError(res.status, text.length > 0 ? text : res.statusText);
        }
        if (!init.parseJson) {
            return undefined as T;
        }
        return (await res.json()) as T;
    }

    return {
        async todoGetAllCategories(): Promise<{ categories: Category[] }> {
            return request<{ categories: Category[] }>("GET", "/api/categories", { parseJson: true });
        },
        async todoCreateCategory(params: { name: string }): Promise<{ category: Category }> {
            const body: Record<string, unknown> = {};
            body["name"] = params.name;
            return request<{ category: Category }>("POST", "/api/category/create", { parseJson: true, authBearer: true, body });
        },
        async todoUpdateCategory(params: { categoryId: string; name: string }): Promise<{ category: Category }> {
            const body: Record<string, unknown> = {};
            body["categoryId"] = params.categoryId;
            body["name"] = params.name;
            return request<{ category: Category }>("PUT", "/api/category/update", { parseJson: true, authBearer: true, body });
        },
        async todoDeleteCategory(params: { categoryId: string }): Promise<void> {
            await request<void>("DELETE", "/api/category/delete", { parseJson: false, authBearer: true, query: { categoryId: String(params.categoryId) } });
        },
        async todoCreateTodo(params: { description: string; categoryId: string; dueDate?: string; assignee?: string }): Promise<{ todo: Todo }> {
            const body: Record<string, unknown> = {};
            body["description"] = params.description;
            body["categoryId"] = params.categoryId;
            if (params.dueDate !== undefined) {
                body["dueDate"] = params.dueDate;
            }
            if (params.assignee !== undefined) {
                body["assignee"] = params.assignee;
            }
            return request<{ todo: Todo }>("POST", "/api/todos/create", { parseJson: true, authBearer: true, body });
        },
        async todoGetAllTodos(params: { categoryId: string }): Promise<{ todoList: TodoItem[] }> {
            return request<{ todoList: TodoItem[] }>("GET", "/api/todos/all", { parseJson: true, query: { categoryId: String(params.categoryId) } });
        },
        async todoToggleTodo(params: { todoId: string }): Promise<{ todo: Todo }> {
            return request<{ todo: Todo }>("PUT", "/api/todos/toggle", { parseJson: true, authBearer: true, query: { todoId: String(params.todoId) } });
        },
        async todoToggleAll(params: { categoryId: string }): Promise<void> {
            await request<void>("PUT", "/api/todos/toggle-all", { parseJson: false, authBearer: true, query: { categoryId: String(params.categoryId) } });
        },
        async todoUpdateTodo(params: { todoId: string; description: string; dueDate?: string }): Promise<void> {
            const body: Record<string, unknown> = {};
            body["todoId"] = params.todoId;
            body["description"] = params.description;
            if (params.dueDate !== undefined) {
                body["dueDate"] = params.dueDate;
            }
            await request<void>("PUT", "/api/todos/update", { parseJson: false, authBearer: true, body });
        },
        async todoDeleteTodo(params: { todoId: string }): Promise<void> {
            await request<void>("DELETE", "/api/todos/delete", { parseJson: false, authBearer: true, query: { todoId: String(params.todoId) } });
        },
        async todoClearDone(params: { categoryId: string }): Promise<void> {
            await request<void>("DELETE", "/api/todos/clear-done", { parseJson: false, authBearer: true, query: { categoryId: String(params.categoryId) } });
        },
        async todoGetUserNames(): Promise<{ names: string[] }> {
            return request<{ names: string[] }>("GET", "/api/users/names", { parseJson: true });
        }
    };
}

function requestUrl(
    baseUrl: string,
    httpPath: string,
    query: Record<string, string | undefined> | undefined
): string {
    const path = `${trimSlash(baseUrl)}${httpPath}`;
    if (!query) {
        return path;
    }
    const params = new URLSearchParams();
    for (const [name, value] of Object.entries(query)) {
        if (value !== undefined) {
            params.set(name, value);
        }
    }
    const encoded = params.toString();
    return encoded.length > 0 ? `${path}?${encoded}` : path;
}

function trimSlash(baseUrl: string): string {
    return baseUrl.endsWith('/') ? baseUrl.slice(0, -1) : baseUrl;
}
