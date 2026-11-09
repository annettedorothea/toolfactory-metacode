import type { EditedCategoryKeyPressedFunctions } from '../generated/todoClient/editedCategoryKeyPressedFunctions.js';

export const editedCategoryKeyPressedFunctions: EditedCategoryKeyPressedFunctions = {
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
