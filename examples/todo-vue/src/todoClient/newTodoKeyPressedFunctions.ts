import type { NewTodoKeyPressedFunctions } from '../generated/todoClient/newTodoKeyPressedFunctions.js';

export const newTodoKeyPressedFunctions: NewTodoKeyPressedFunctions = {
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
