import { APP_VERSION, type Journal, type JournalStage } from '../../journal/journal.js';
import { requireBagFields } from '../../utils/requireBagFields.js';
import { bagForJournal } from '../../utils/bagForJournal.js';
import type { Runtime, SimulationFlag, DevExecuteFlag } from '../../utils/runtime.js';
import type { Spawn } from '../../utils/spawn.js';
import type { Transaction } from '../../utils/transaction.js';
import { toggleAllFunctions } from '../../../todo/toggleAllFunctions.js';
import type { TodoModules } from '../todoApi.js';
import type { TodoLookups } from '../todoLookups.js';
import type { TodoEffects } from '../todoEffects.js';
import type { TodoGateways } from '../todoGateways.js';
import type { ToggleAllBag, ToggleAllOutcome } from '../todoTypes.js';
import { BAG_VERSION } from '../todoTypes.js';

const MODULE = 'todo';
const COMMAND = 'toggleAll';

export type ToggleAllDeps = Runtime & SimulationFlag & DevExecuteFlag & {
    lookups: TodoLookups
    effects: TodoEffects
    gateways: TodoGateways
    journal: Journal
    spawn: Spawn
    transaction: Transaction
    modules: TodoModules
};

export type ToggleAllCallOptions = {
    id?: string
    timestamp?: string
    credential?: string
};

export async function toggleAll(
    categoryId: string,
    deps: ToggleAllDeps,
    options?: ToggleAllCallOptions
): Promise<void> {
    const bag: ToggleAllBag = {
        id: options?.id ?? deps.uuid(),
        timestamp: options?.timestamp ?? deps.now(),
        bagVersion: BAG_VERSION,
        credential: options?.credential,
        categoryId,
    };
    return executeToggleAll(bag, deps);
}

export async function executeToggleAll(
    bag: ToggleAllBag,
    deps: ToggleAllDeps
): Promise<void> {
    return deps.transaction.run('todo.toggleAll', () => runToggleAll(bag, deps));
}

async function runToggleAll(
    bag: ToggleAllBag,
    deps: ToggleAllDeps
): Promise<void> {
    let stage: JournalStage = 'beforePins';
    let outcome: ToggleAllOutcome;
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

        await toggleAllFunctions.setDone(bag, deps.lookups);
        await toggleAllFunctions.setIds(bag, deps.lookups);
        await toggleAllFunctions.setUpdatedDateTime(bag, deps.lookups);

        stage = 'afterResolve';
        outcome = await toggleAllFunctions.resolveOutcome(bag, deps.lookups);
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
        await applyToggleAllEffects(outcome, bag, deps.effects);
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

export async function applyToggleAllEffects(outcome: ToggleAllOutcome, bag: ToggleAllBag, effects: TodoEffects): Promise<void> {
    if (outcome === 'success') {
        requireBagFields(bag, ['ids', 'done', 'updatedDateTime'] as const);
        await effects.toggleAll({
            ids: bag.ids,
            done: bag.done,
            updatedDateTime: bag.updatedDateTime,
        });
        return;
    }
    const _exhaustive: never = outcome;
    throw new Error(`Unhandled outcome '${_exhaustive}'`);
}
