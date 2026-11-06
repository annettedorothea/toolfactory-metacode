import type { ToggleAllBag, TodoGateways } from './generated/types.js';

export const toggleAllFunctions = {
    async callTool(bag: ToggleAllBag, gateways: TodoGateways): Promise<void> {
        bag.result = await gateways.toggleAllHttp({
            categoryId: bag.categoryId,
            uuid: bag.uuid
        });
    }
};
