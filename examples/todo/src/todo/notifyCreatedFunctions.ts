import type { NotifyCreatedFunctions } from '../generated/todo/notifyCreatedFunctions.js';

export const notifyCreatedFunctions: NotifyCreatedFunctions = {
    choose(_bag, _views) {
        return 'success';
    }
};
