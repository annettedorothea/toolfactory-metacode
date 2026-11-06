import { getAllTodosFunctions } from '../../getAllTodosFunctions.js';
import type { GetAllTodosBag, TodoGateways } from '../types.js';

export type GetAllTodosDeps = {
    gateways: TodoGateways;
};

export async function getAllTodos(
    categoryId: string,
    uuid: string | undefined,
    credential: string | undefined,
    deps: GetAllTodosDeps
): Promise<unknown> {
    const bag: GetAllTodosBag = {
        categoryId,
        uuid,
        credential: credential?.trim() || undefined
    };

    await getAllTodosFunctions.callTool(bag, deps.gateways);

    return bag.result ?? null;
}
