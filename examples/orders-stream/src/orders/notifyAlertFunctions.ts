import type { NotifyAlertFunctions } from '../generated/orders/notifyAlertFunctions.js';

export const notifyAlertFunctions: NotifyAlertFunctions = {
    async resolveOutcome(_bag, _lookups) {
        return 'success';
    }
};
