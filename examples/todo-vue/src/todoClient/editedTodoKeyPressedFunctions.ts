import type { EditedTodoKeyPressedFunctions } from '../generated/todoClient/editedTodoKeyPressedFunctions.js';

export const editedTodoKeyPressedFunctions: EditedTodoKeyPressedFunctions = {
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
