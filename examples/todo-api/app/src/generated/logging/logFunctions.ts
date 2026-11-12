import type { LoggingLookups } from './loggingLookups.js';
import type { LogBag, LogOutcome } from './loggingTypes.js';

export interface LogFunctions {
    resolveOutcome(bag: LogBag, lookups: LoggingLookups): Promise<LogOutcome>
}
