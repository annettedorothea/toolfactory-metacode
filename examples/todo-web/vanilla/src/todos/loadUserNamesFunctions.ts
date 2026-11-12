import type { LoadUserNamesFunctions } from '../generated/todos/loadUserNamesFunctions.js';

export const loadUserNamesFunctions: LoadUserNamesFunctions = {
    async setNames(bag, _lookups) {
        bag.names = bag.userNamesResult?.names ?? [];
    },
    async resolveOutcome(_bag, _lookups) {
        return 'ok';
    }
};
