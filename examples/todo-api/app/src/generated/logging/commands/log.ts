import { APP_VERSION, type Journal, type JournalStage } from '../../journal/journal.js';
import { requireBagFields } from '../../utils/requireBagFields.js';
import { bagForJournal } from '../../utils/bagForJournal.js';
import type { Runtime, SimulationFlag, DevExecuteFlag } from '../../utils/runtime.js';
import type { Spawn } from '../../utils/spawn.js';
import type { Transaction } from '../../utils/transaction.js';
import { logFunctions } from '../../../logging/logFunctions.js';
import type { LoggingModules } from '../loggingApi.js';
import type { LoggingLookups } from '../loggingLookups.js';
import type { LoggingEffects } from '../loggingEffects.js';
import type { LoggingGateways } from '../loggingGateways.js';
import type { LogBag, LogOutcome } from '../loggingTypes.js';
import { BAG_VERSION } from '../loggingTypes.js';

const MODULE = 'logging';
const COMMAND = 'log';

export type LogDeps = Runtime & SimulationFlag & DevExecuteFlag & {
    lookups: LoggingLookups
    effects: LoggingEffects
    gateways: LoggingGateways
    journal: Journal
    spawn: Spawn
    transaction: Transaction
    modules: LoggingModules
};

export type LogCallOptions = {
    id?: string
    timestamp?: string
    credential?: string
};

export async function log(
    description: string,
    deps: LogDeps,
    options?: LogCallOptions
): Promise<void> {
    const bag: LogBag = {
        id: options?.id ?? deps.uuid(),
        timestamp: options?.timestamp ?? deps.now(),
        bagVersion: BAG_VERSION,
        credential: options?.credential,
        description,
    };
    return executeLog(bag, deps);
}

export async function executeLog(
    bag: LogBag,
    deps: LogDeps
): Promise<void> {
    return deps.transaction.run('logging.log', () => runLog(bag, deps));
}

async function runLog(
    bag: LogBag,
    deps: LogDeps
): Promise<void> {
    let stage: JournalStage = 'beforePins';
    let outcome: LogOutcome;
    try {
        await deps.journal.write({
            stage,
            module: MODULE,
            command: COMMAND,
            bagVersion: bag.bagVersion,
            appVersion: APP_VERSION,
            simulation: deps.simulation,
            devExecute: deps.devExecute,
            bag: bagForJournal(bag, deps),
        });

        stage = 'beforeResolve';
        await deps.journal.write({
            stage,
            module: MODULE,
            command: COMMAND,
            bagVersion: bag.bagVersion,
            appVersion: APP_VERSION,
            simulation: deps.simulation,
            devExecute: deps.devExecute,
            bag: bagForJournal(bag, deps),
        });


        stage = 'afterResolve';
        outcome = await logFunctions.resolveOutcome(bag, deps.lookups);
        await deps.journal.write({
            stage,
            module: MODULE,
            command: COMMAND,
            bagVersion: bag.bagVersion,
            appVersion: APP_VERSION,
            simulation: deps.simulation,
            devExecute: deps.devExecute,
            bag: bagForJournal(bag, deps),
            outcome,
        });
        await applyLogEffects(outcome, bag, deps.effects);
        stage = 'beforeReturn';
        await deps.journal.write({
            stage,
            module: MODULE,
            command: COMMAND,
            bagVersion: bag.bagVersion,
            appVersion: APP_VERSION,
            simulation: deps.simulation,
            devExecute: deps.devExecute,
            bag: bagForJournal(bag, deps),
            outcome,
        });
    } catch (error) {
        try {
            await deps.journal.write({
                stage,
                module: MODULE,
                command: COMMAND,
                bagVersion: bag.bagVersion,
                appVersion: APP_VERSION,
                simulation: deps.simulation,
                devExecute: deps.devExecute,
                bag: bagForJournal(bag, deps),
                error,
            });
        } catch {
        }
        throw error;
    }
    if (outcome === 'success') {
            return;
    }
    const _exhaustive: never = outcome;
    throw new Error(`Unhandled outcome '${_exhaustive}'`);
}

export async function applyLogEffects(outcome: LogOutcome, bag: LogBag, effects: LoggingEffects): Promise<void> {
    if (outcome === 'success') {
        requireBagFields(bag, ['description'] as const);
        await effects.appendLog({
            description: bag.description,
        });
        return;
    }
    const _exhaustive: never = outcome;
    throw new Error(`Unhandled outcome '${_exhaustive}'`);
}
