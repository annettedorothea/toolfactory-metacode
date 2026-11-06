import type { UpdateTodoBag, TodoGateways } from './generated/types.js';

export const updateTodoFunctions = {
    async callTool(bag: UpdateTodoBag, gateways: TodoGateways): Promise<void> {
        bag.result = await gateways.updateTodoHttp({
            uuid: bag.uuid,
            id: bag.id,
            description: bag.description
        });
    }
};
