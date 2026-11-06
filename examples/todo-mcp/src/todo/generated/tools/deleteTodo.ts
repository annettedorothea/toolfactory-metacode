import { deleteTodoFunctions } from '../../deleteTodoFunctions.js';
import type { DeleteTodoBag, TodoGateways } from '../types.js';

export type DeleteTodoDeps = {
    gateways: TodoGateways;
};

export async function deleteTodo(
    id: string,
    uuid: string | undefined,
    credential: string | undefined,
    deps: DeleteTodoDeps
): Promise<unknown> {
    const bag: DeleteTodoBag = {
        id,
        uuid,
        credential: credential?.trim() || undefined
    };

    await deleteTodoFunctions.callTool(bag, deps.gateways);

    return bag.result ?? null;
}
