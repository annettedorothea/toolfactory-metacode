import type { ShellViewFunctions } from '../generated/commons/shellViewFunctions.js';

export const shellViewFunctions: ShellViewFunctions = {
    async computeSessionLabel(bag) {
        bag.sessionLabel = bag.loggedIn ? `${bag.customerId} · ${bag.role}` : '';
    }
};
