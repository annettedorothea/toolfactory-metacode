import type { InitFunctions } from '../generated/todoClient/initFunctions.js';

export const initFunctions: InitFunctions = {
    async resolve(_bag, _lookups, _gateways) {
        return 'success';
    }
};
