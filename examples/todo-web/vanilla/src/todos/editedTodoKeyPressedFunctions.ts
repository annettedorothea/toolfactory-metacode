import type { EditedTodoKeyPressedFunctions } from '../generated/todos/editedTodoKeyPressedFunctions.js';

export const editedTodoKeyPressedFunctions: EditedTodoKeyPressedFunctions = {
    async resolveOutcome(bag) {
        if (bag.keyCode === 13) {
            return 'enter';
        }
        if (bag.keyCode === 27) {
            return 'esc';
        }
        return 'other';
    }
};
