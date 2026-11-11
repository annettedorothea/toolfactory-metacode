import { APP_VERSION, type Journal, type JournalStage } from '../../journal/journal.js';
import type { Runtime, SimulationFlag, DevExecuteFlag } from '../../utils/runtime.js';
import type { Spawn } from '../../utils/spawn.js';
import type { Transaction } from '../../utils/transaction.js';
import { toggleAllFunctions } from '../../../todoClient/toggleAllFunctions.js';
import type { TodoClientModules } from '../todoClientApi.js';
import type { TodoClientLookups } from '../todoClientLookups.js';
import type { TodoClientEffects } from '../todoClientEffects.js';
import type { TodoClientGateways } from '../todoClientGateways.js';
import type { ToggleAllBag, ToggleAllOutcome } from '../todoClientTypes.js';
import { BAG_VERSION } from '../todoClientTypes.js';

const MODULE = 'todoClient';
const COMMAND = 'toggleAll';

export type ToggleAllDeps = Runtime & SimulationFlag & DevExecuteFlag & {
    lookups: TodoClientLookups
    effects: TodoClientEffects
    gateways: TodoClientGateways
    journal: Journal
    spawn: Spawn
    transaction: Transaction
    modules: TodoClientModules
};

export type ToggleAllCallOptions = {
    id?: string
    timestamp?: string
};

export async function toggleAll(
    categoryId: string,
    categoryName: string,
    filter: string,
    deps: ToggleAllDeps,
    options?: ToggleAllCallOptions
): Promise<void> {
    const bag: ToggleAllBag = {
        id: options?.id ?? deps.uuid(),
        timestamp: options?.timestamp ?? deps.now(),
        bagVersion: BAG_VERSION,
        categoryId,
        categoryName,
        filter,
    };
    return executeToggleAll(bag, deps);
}

export async function executeToggleAll(
    bag: ToggleAllBag,
    deps: ToggleAllDeps
): Promise<void> {
    return deps.transaction.run('todoClient.toggleAll', () => runToggleAll(bag, deps));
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

        if (deps.simulation) {
            if (bag.toggled === undefined) {
                throw new Error('simulation: missing gateway stub toggled');
            }
        } else {
            if (bag.toggled !== undefined) {
                throw new Error('gateway stub present but simulation is off: toggled');
            }
            bag.toggled = await deps.gateways.apiToggleAll(bag.categoryId!);
        }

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
            bag,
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
            bag,
            outcome,
        });
        if (outcome === 'success') {
            await deps.modules.todoClient.reloadTodos({ categoryId: bag.categoryId!, categoryName: bag.categoryName!, filter: bag.filter! });
        }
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

export async function applyToggleAllEffects(outcome: ToggleAllOutcome, _bag: ToggleAllBag, _effects: TodoClientEffects): Promise<void> {
    if (outcome === 'success') {
        return;
    }
    const _exhaustive: never = outcome;
    throw new Error(`Unhandled outcome '${_exhaustive}'`);
}
