import { toggleTodoFunctions } from '../../toggleTodoFunctions.js';
import type { TodoGateways, ToggleTodoBag } from '../types.js';

export type ToggleTodoDeps = {
    gateways: TodoGateways;
};

export async function toggleTodo(
    id: string,
    uuid: string | undefined,
    credential: string | undefined,
    deps: ToggleTodoDeps
): Promise<unknown> {
    const bag: ToggleTodoBag = {
        id,
        uuid,
        credential: credential?.trim() || undefined
    };

    await toggleTodoFunctions.callTool(bag, deps.gateways);

    return bag.result ?? null;
}
