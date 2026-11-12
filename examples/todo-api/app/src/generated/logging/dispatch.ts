import type { Journal } from '../journal/journal.js';
import type { Runtime, SimulationFlag, DevExecuteFlag } from '../utils/runtime.js';
import type { Spawn } from '../utils/spawn.js';
import type { Transaction } from '../utils/transaction.js';
import type { LoggingModules } from './loggingApi.js';
import type { LoggingLookups } from './loggingLookups.js';
import type { LoggingGateways } from './loggingGateways.js';
import type { LoggingEffects } from './loggingEffects.js';
import { executeLog } from './commands/log.js';
import type { LogBag } from './loggingTypes.js';

export type LoggingDispatchDeps = Runtime & SimulationFlag & DevExecuteFlag & {
    lookups: LoggingLookups
    effects: LoggingEffects
    gateways: LoggingGateways
    journal: Journal
    spawn: Spawn
    transaction: Transaction
    modules: LoggingModules
};

export async function dispatch(
    op: string,
    bag: unknown,
    deps: LoggingDispatchDeps
): Promise<unknown> {
    if (op === 'log') {
        return executeLog(bag as LogBag, deps);
    }
    throw new Error(`No dispatch handler for '${op}'`);
}
