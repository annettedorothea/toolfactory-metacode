import { executeHttp } from './executeHttp.js';

export type TodoHttpGateways = {
    createCategoryHttp(input: {
        uuid?: string;
        categoryId: string;
        headers?: Record<string, string>;
    }): Promise<unknown>;
    createTodoHttp(input: {
        uuid?: string;
        description: string;
        categoryId: string;
        headers?: Record<string, string>;
    }): Promise<unknown>;
    getAllTodosHttp(input: {
        categoryId: string;
        uuid?: string;
        headers?: Record<string, string>;
    }): Promise<unknown>;
    toggleTodoHttp(input: {
        id: string;
        uuid?: string;
        headers?: Record<string, string>;
    }): Promise<unknown>;
    toggleAllHttp(input: {
        categoryId: string;
        uuid?: string;
        headers?: Record<string, string>;
    }): Promise<unknown>;
    updateTodoHttp(input: {
        uuid?: string;
        id: string;
        description: string;
        headers?: Record<string, string>;
    }): Promise<unknown>;
    deleteTodoHttp(input: {
        id: string;
        uuid?: string;
        headers?: Record<string, string>;
    }): Promise<unknown>;
    clearDoneHttp(input: {
        categoryId: string;
        uuid?: string;
        headers?: Record<string, string>;
    }): Promise<unknown>;
};

export type TodoHttpGatewayConfig = {
    baseUrl?: string;
};

export function createTodoHttpGateways(config: TodoHttpGatewayConfig): TodoHttpGateways {
    return {
        async createCategoryHttp(input) {
            const baseUrl = config.baseUrl?.trim();
            if (!baseUrl) {
                throw new Error('baseUrl is required for createCategoryHttp');
            }
            return executeHttp({
                baseUrl,
                request: {
                    method: 'POST',
                    path: '/category/create',
                    query: { uuid: input.uuid },
                    body: { categoryId: input.categoryId },
                    headers: input.headers
                }
            });
        },
        async createTodoHttp(input) {
            const baseUrl = config.baseUrl?.trim();
            if (!baseUrl) {
                throw new Error('baseUrl is required for createTodoHttp');
            }
            return executeHttp({
                baseUrl,
                request: {
                    method: 'POST',
                    path: '/todos/create',
                    query: { uuid: input.uuid },
                    body: { description: input.description, categoryId: input.categoryId },
                    headers: input.headers
                }
            });
        },
        async getAllTodosHttp(input) {
            const baseUrl = config.baseUrl?.trim();
            if (!baseUrl) {
                throw new Error('baseUrl is required for getAllTodosHttp');
            }
            return executeHttp({
                baseUrl,
                request: {
                    method: 'GET',
                    path: '/todos/all',
                    query: { categoryId: input.categoryId, uuid: input.uuid },
                    headers: input.headers
                }
            });
        },
        async toggleTodoHttp(input) {
            const baseUrl = config.baseUrl?.trim();
            if (!baseUrl) {
                throw new Error('baseUrl is required for toggleTodoHttp');
            }
            return executeHttp({
                baseUrl,
                request: {
                    method: 'PUT',
                    path: '/todos/toggle',
                    query: { id: input.id, uuid: input.uuid },
                    headers: input.headers
                }
            });
        },
        async toggleAllHttp(input) {
            const baseUrl = config.baseUrl?.trim();
            if (!baseUrl) {
                throw new Error('baseUrl is required for toggleAllHttp');
            }
            return executeHttp({
                baseUrl,
                request: {
                    method: 'PUT',
                    path: '/todos/toggle-all',
                    query: { categoryId: input.categoryId, uuid: input.uuid },
                    headers: input.headers
                }
            });
        },
        async updateTodoHttp(input) {
            const baseUrl = config.baseUrl?.trim();
            if (!baseUrl) {
                throw new Error('baseUrl is required for updateTodoHttp');
            }
            return executeHttp({
                baseUrl,
                request: {
                    method: 'PUT',
                    path: '/todos/update',
                    query: { uuid: input.uuid },
                    body: { id: input.id, description: input.description },
                    headers: input.headers
                }
            });
        },
        async deleteTodoHttp(input) {
            const baseUrl = config.baseUrl?.trim();
            if (!baseUrl) {
                throw new Error('baseUrl is required for deleteTodoHttp');
            }
            return executeHttp({
                baseUrl,
                request: {
                    method: 'DELETE',
                    path: '/todos/delete',
                    query: { id: input.id, uuid: input.uuid },
                    headers: input.headers
                }
            });
        },
        async clearDoneHttp(input) {
            const baseUrl = config.baseUrl?.trim();
            if (!baseUrl) {
                throw new Error('baseUrl is required for clearDoneHttp');
            }
            return executeHttp({
                baseUrl,
                request: {
                    method: 'DELETE',
                    path: '/todos/clear-done',
                    query: { categoryId: input.categoryId, uuid: input.uuid },
                    headers: input.headers
                }
            });
        }
    };
}
