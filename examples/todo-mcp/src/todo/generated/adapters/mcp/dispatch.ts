import { clearDone } from '../../tools/clearDone.js';
import { createCategory } from '../../tools/createCategory.js';
import { createTodo } from '../../tools/createTodo.js';
import { deleteTodo } from '../../tools/deleteTodo.js';
import { getAllTodos } from '../../tools/getAllTodos.js';
import { toggleAll } from '../../tools/toggleAll.js';
import { toggleTodo } from '../../tools/toggleTodo.js';
import { updateTodo } from '../../tools/updateTodo.js';
import { whoami } from '../../../whoami.js';
import type { TodoGateways } from '../../types.js';

export type DispatchDeps = {
    gateways: TodoGateways;
    credential?: string;
};

export async function dispatchTool(
    toolName: string,
    args: Record<string, unknown>,
    deps: DispatchDeps
): Promise<unknown> {
    switch (toolName) {
        case 'createCategory':
            return createCategory(
                typeof args.uuid === 'string' ? args.uuid : undefined,
                String(args.categoryId ?? ''),
                deps.credential,
                { gateways: deps.gateways }
            );
        case 'createTodo':
            return createTodo(
                typeof args.uuid === 'string' ? args.uuid : undefined,
                String(args.description ?? ''),
                String(args.categoryId ?? ''),
                deps.credential,
                { gateways: deps.gateways }
            );
        case 'getAllTodos':
            return getAllTodos(
                String(args.categoryId ?? ''),
                typeof args.uuid === 'string' ? args.uuid : undefined,
                deps.credential,
                { gateways: deps.gateways }
            );
        case 'toggleTodo':
            return toggleTodo(
                String(args.id ?? ''),
                typeof args.uuid === 'string' ? args.uuid : undefined,
                deps.credential,
                { gateways: deps.gateways }
            );
        case 'toggleAll':
            return toggleAll(
                String(args.categoryId ?? ''),
                typeof args.uuid === 'string' ? args.uuid : undefined,
                deps.credential,
                { gateways: deps.gateways }
            );
        case 'updateTodo':
            return updateTodo(
                typeof args.uuid === 'string' ? args.uuid : undefined,
                String(args.id ?? ''),
                String(args.description ?? ''),
                deps.credential,
                { gateways: deps.gateways }
            );
        case 'deleteTodo':
            return deleteTodo(
                String(args.id ?? ''),
                typeof args.uuid === 'string' ? args.uuid : undefined,
                deps.credential,
                { gateways: deps.gateways }
            );
        case 'clearDone':
            return clearDone(
                String(args.categoryId ?? ''),
                typeof args.uuid === 'string' ? args.uuid : undefined,
                deps.credential,
                { gateways: deps.gateways }
            );
        case 'whoami':
            return whoami(deps.credential);
        default:
            throw new Error(`Unknown tool: ${toolName}`);
    }
}

export function toolResultToMcp(value: unknown): {
    content: Array<{ type: 'text'; text: string }>;
    structuredContent?: Record<string, unknown>;
} {
    const text = JSON.stringify(value, null, 2);
    if (value !== null && typeof value === 'object' && !Array.isArray(value)) {
        return {
            content: [{ type: 'text', text }],
            structuredContent: value as Record<string, unknown>
        };
    }
    return {
        content: [{ type: 'text', text }]
    };
}
