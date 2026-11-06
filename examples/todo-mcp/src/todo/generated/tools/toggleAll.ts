import { toggleAllFunctions } from '../../toggleAllFunctions.js';
import type { TodoGateways, ToggleAllBag } from '../types.js';

export type ToggleAllDeps = {
    gateways: TodoGateways;
};

export async function toggleAll(
    categoryId: string,
    uuid: string | undefined,
    credential: string | undefined,
    deps: ToggleAllDeps
): Promise<unknown> {
    const bag: ToggleAllBag = {
        categoryId,
        uuid,
        credential: credential?.trim() || undefined
    };

    await toggleAllFunctions.callTool(bag, deps.gateways);

    return bag.result ?? null;
}
