import type { TodoGateways } from '../../generated/todo/todoGateways.js';

export const IDP_USER_NAMES = ['alice', 'bob', 'admin'];

export function createPassthroughTodoGateways(): TodoGateways {
    return {
        async listUserNames() {
            return [...IDP_USER_NAMES];
        }
    };
}

export function createTodoGateways(): TodoGateways {
    return {
        async listUserNames() {
            return [...IDP_USER_NAMES];
        }
    };
}
