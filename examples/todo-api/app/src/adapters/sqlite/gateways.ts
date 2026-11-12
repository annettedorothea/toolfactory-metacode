import type { TodoGateways } from '../../generated/todo/todoGateways.js';

const HARDCODED_USER_NAMES = ['Ada', 'Grace', 'Linus', 'Margaret'];

export function createPassthroughTodoGateways(): TodoGateways {
    return {
        async listUserNames() {
            return [...HARDCODED_USER_NAMES];
        }
    };
}

export function createTodoGateways(): TodoGateways {
    return {
        async listUserNames() {
            return [...HARDCODED_USER_NAMES];
        }
    };
}
