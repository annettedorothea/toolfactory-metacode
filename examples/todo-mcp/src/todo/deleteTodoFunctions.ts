import type { DeleteTodoBag, TodoGateways } from './generated/types.js';

export const deleteTodoFunctions = {
    async callTool(bag: DeleteTodoBag, gateways: TodoGateways): Promise<void> {
        bag.result = await gateways.deleteTodoHttp({
            id: bag.id,
            uuid: bag.uuid
        });
    }
};
