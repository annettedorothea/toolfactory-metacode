import type { CreateTodoBag, TodoGateways } from './generated/types.js';

export const createTodoFunctions = {
    async callTool(bag: CreateTodoBag, gateways: TodoGateways): Promise<void> {
        bag.result = await gateways.createTodoHttp({
            uuid: bag.uuid,
            description: bag.description,
            categoryId: bag.categoryId
        });
    }
};
