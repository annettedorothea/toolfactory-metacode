import type { ProcessOrderLineFunctions } from '../generated/orders/processOrderLineFunctions.js';

export const processOrderLineFunctions: ProcessOrderLineFunctions = {
    async resolveOutcome(bag, _lookups) {
        if (bag.kind === 'purchase') {
            return 'purchase';
        }
        if (bag.kind === 'refund') {
            return 'refund';
        }
        if (bag.kind === 'cancel') {
            return 'cancel';
        }
        return 'invalid';
    }
};
