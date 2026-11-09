import type { NewCategoryKeyPressedFunctions } from '../generated/todoClient/newCategoryKeyPressedFunctions.js';

export const newCategoryKeyPressedFunctions: NewCategoryKeyPressedFunctions = {
    async resolve(bag, _lookups, _gateways) {
        if (bag.keyCode === 13) {
            return 'enter';
        }
        if (bag.keyCode === 27) {
            return 'esc';
        }
        return 'other';
    }
};
