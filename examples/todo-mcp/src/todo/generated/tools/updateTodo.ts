import { updateTodoFunctions } from '../../updateTodoFunctions.js';
import type { TodoGateways, UpdateTodoBag } from '../types.js';

export type UpdateTodoDeps = {
    gateways: TodoGateways;
};

export async function updateTodo(
    uuid: string | undefined,
    id: string,
    description: string,
    credential: string | undefined,
    deps: UpdateTodoDeps
): Promise<unknown> {
    const bag: UpdateTodoBag = {
        uuid,
        id,
        description,
        credential: credential?.trim() || undefined
    };

    await updateTodoFunctions.callTool(bag, deps.gateways);

    return bag.result ?? null;
}
