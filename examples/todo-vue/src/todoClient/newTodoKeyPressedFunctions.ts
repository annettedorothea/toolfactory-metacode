import type { NewTodoKeyPressedFunctions } from '../generated/todoClient/newTodoKeyPressedFunctions.js';

export const newTodoKeyPressedFunctions: NewTodoKeyPressedFunctions = {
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
