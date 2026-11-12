import type { NewTodoKeyPressedFunctions } from '../generated/todos/newTodoKeyPressedFunctions.js';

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
