import { createTodoFunctions } from '../../createTodoFunctions.js';
import type { CreateTodoBag, TodoGateways } from '../types.js';

export type CreateTodoDeps = {
    gateways: TodoGateways;
};

export async function createTodo(
    uuid: string | undefined,
    description: string,
    categoryId: string,
    credential: string | undefined,
    deps: CreateTodoDeps
): Promise<unknown> {
    const bag: CreateTodoBag = {
        uuid,
        description,
        categoryId,
        credential: credential?.trim() || undefined
    };

    await createTodoFunctions.callTool(bag, deps.gateways);

    return bag.result ?? null;
}
