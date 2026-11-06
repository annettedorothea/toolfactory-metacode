import type { ToggleTodoBag, TodoGateways } from './generated/types.js';

export const toggleTodoFunctions = {
    async callTool(bag: ToggleTodoBag, gateways: TodoGateways): Promise<void> {
        bag.result = await gateways.toggleTodoHttp({
            id: bag.id,
            uuid: bag.uuid
        });
    }
};
