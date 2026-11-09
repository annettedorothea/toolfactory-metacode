import type { EditedTodoKeyPressedFunctions } from '../generated/todoClient/editedTodoKeyPressedFunctions.js';

export const editedTodoKeyPressedFunctions: EditedTodoKeyPressedFunctions = {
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
