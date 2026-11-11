import { APP_VERSION, type Journal, type JournalStage } from '../../journal/journal.js';
import { requireBagFields } from '../../utils/requireBagFields.js';
import type { Runtime, SimulationFlag, DevExecuteFlag } from '../../utils/runtime.js';
import type { Spawn } from '../../utils/spawn.js';
import type { Transaction } from '../../utils/transaction.js';
import { newTodoDueDateChangedFunctions } from '../../../todoClient/newTodoDueDateChangedFunctions.js';
import type { TodoClientModules } from '../todoClientApi.js';
import type { TodoClientLookups } from '../todoClientLookups.js';
import type { TodoClientEffects } from '../todoClientEffects.js';
import type { TodoClientGateways } from '../todoClientGateways.js';
import type { NewTodoDueDateChangedBag, NewTodoDueDateChangedOutcome } from '../todoClientTypes.js';
import { BAG_VERSION } from '../todoClientTypes.js';

const MODULE = 'todoClient';
const COMMAND = 'newTodoDueDateChanged';

export type NewTodoDueDateChangedDeps = Runtime & SimulationFlag & DevExecuteFlag & {
    lookups: TodoClientLookups
    effects: TodoClientEffects
    gateways: TodoClientGateways
    journal: Journal
    spawn: Spawn
    transaction: Transaction
    modules: TodoClientModules
};

export type NewTodoDueDateChangedCallOptions = {
    id?: string
    timestamp?: string
};

export async function newTodoDueDateChanged(
    value: string,
    deps: NewTodoDueDateChangedDeps,
    options?: NewTodoDueDateChangedCallOptions
): Promise<void> {
    const bag: NewTodoDueDateChangedBag = {
        id: options?.id ?? deps.uuid(),
        timestamp: options?.timestamp ?? deps.now(),
        bagVersion: BAG_VERSION,
        value,
    };
    return executeNewTodoDueDateChanged(bag, deps);
}

export async function executeNewTodoDueDateChanged(
    bag: NewTodoDueDateChangedBag,
    deps: NewTodoDueDateChangedDeps
): Promise<void> {
    return deps.transaction.run('todoClient.newTodoDueDateChanged', () => runNewTodoDueDateChanged(bag, deps));
}

async function runNewTodoDueDateChanged(
    bag: NewTodoDueDateChangedBag,
    deps: NewTodoDueDateChangedDeps
): Promise<void> {
    let stage: JournalStage = 'beforePins';
    let outcome: NewTodoDueDateChangedOutcome;
    try {
        await deps.journal.write({
            stage,
            module: MODULE,
            command: COMMAND,
            bagVersion: bag.bagVersion,
            appVersion: APP_VERSION,
            simulation: deps.simulation,
            devExecute: deps.devExecute,
            bag,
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
            bag,
        });


        stage = 'afterResolve';
        outcome = await newTodoDueDateChangedFunctions.resolveOutcome(bag, deps.lookups);
        await deps.journal.write({
            stage,
            module: MODULE,
            command: COMMAND,
            bagVersion: bag.bagVersion,
            appVersion: APP_VERSION,
            simulation: deps.simulation,
            devExecute: deps.devExecute,
            bag,
            outcome,
        });
        await applyNewTodoDueDateChangedEffects(outcome, bag, deps.effects);
        stage = 'beforeReturn';
        await deps.journal.write({
            stage,
            module: MODULE,
            command: COMMAND,
            bagVersion: bag.bagVersion,
            appVersion: APP_VERSION,
            simulation: deps.simulation,
            devExecute: deps.devExecute,
            bag,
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
                bag,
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

export async function applyNewTodoDueDateChangedEffects(outcome: NewTodoDueDateChangedOutcome, bag: NewTodoDueDateChangedBag, effects: TodoClientEffects): Promise<void> {
    if (outcome === 'success') {
        requireBagFields(bag, ['value'] as const);
        await effects.setDraftDueDate({
            value: bag.value,
        });
        return;
    }
    const _exhaustive: never = outcome;
    throw new Error(`Unhandled outcome '${_exhaustive}'`);
}
