import type { EditedCategoryKeyPressedFunctions } from '../generated/todoClient/editedCategoryKeyPressedFunctions.js';

export const editedCategoryKeyPressedFunctions: EditedCategoryKeyPressedFunctions = {
    async resolveOutcome(bag, _lookups) {
        if (bag.keyCode === 13) {
            return 'enter';
        }
        if (bag.keyCode === 27) {
            return 'esc';
        }
        return 'other';
    }
};
