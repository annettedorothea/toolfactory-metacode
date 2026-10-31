import type { ToggleAllFunctions } from '../generated/todoClient/toggleAllFunctions.js';

export const toggleAllFunctions: ToggleAllFunctions = {
    async resolve(bag, _lookups, gateways) {
        await gateways.apiToggleAll(bag.categoryId);
        return 'success';
    }
};
