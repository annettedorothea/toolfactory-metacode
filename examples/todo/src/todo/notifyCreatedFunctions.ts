import type { NotifyCreatedFunctions } from '../generated/todo/notifyCreatedFunctions.js';

export const notifyCreatedFunctions: NotifyCreatedFunctions = {
    async choose(_bag, _views) {
        return 'success';
    }
};
