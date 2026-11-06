import type { ClearDoneBag, TodoGateways } from './generated/types.js';

export const clearDoneFunctions = {
    async callTool(bag: ClearDoneBag, gateways: TodoGateways): Promise<void> {
        bag.result = await gateways.clearDoneHttp({
            categoryId: bag.categoryId,
            uuid: bag.uuid
        });
    }
};
