import type { LogFunctions } from '../generated/logging/logFunctions.js';

export const logFunctions: LogFunctions = {
    async resolveOutcome(_bag, _lookups) {
        return 'success';
    }
};
