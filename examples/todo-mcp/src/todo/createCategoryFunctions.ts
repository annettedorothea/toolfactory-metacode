import type { CreateCategoryBag, TodoGateways } from './generated/types.js';

export const createCategoryFunctions = {
    async callTool(bag: CreateCategoryBag, gateways: TodoGateways): Promise<void> {
        bag.result = await gateways.createCategoryHttp({
            uuid: bag.uuid,
            categoryId: bag.categoryId
        });
    }
};
