import { createCategoryFunctions } from '../../createCategoryFunctions.js';
import type { CreateCategoryBag, TodoGateways } from '../types.js';

export type CreateCategoryDeps = {
    gateways: TodoGateways;
};

export async function createCategory(
    uuid: string | undefined,
    categoryId: string,
    credential: string | undefined,
    deps: CreateCategoryDeps
): Promise<unknown> {
    const bag: CreateCategoryBag = {
        uuid,
        categoryId,
        credential: credential?.trim() || undefined
    };

    await createCategoryFunctions.callTool(bag, deps.gateways);

    return bag.result ?? null;
}
