import type { GetAllTodosBag, TodoGateways } from './generated/types.js';

export const getAllTodosFunctions = {
    async callTool(bag: GetAllTodosBag, gateways: TodoGateways): Promise<void> {
        bag.result = await gateways.getAllTodosHttp({
            categoryId: bag.categoryId,
            uuid: bag.uuid
        });
    }
};
