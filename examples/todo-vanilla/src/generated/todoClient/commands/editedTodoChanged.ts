import { APP_VERSION, type Journal, type JournalStage } from '../../journal/journal.js';
import { requireBagFields } from '../../utils/requireBagFields.js';
import type { Runtime, SimulationFlag, DevExecuteFlag } from '../../utils/runtime.js';
import type { Spawn } from '../../utils/spawn.js';
import type { Transaction } from '../../utils/transaction.js';
import { editedTodoChangedFunctions } from '../../../todoClient/editedTodoChangedFunctions.js';
import type { TodoClientModules } from '../todoClientApi.js';
import type { TodoClientLookups } from '../todoClientLookups.js';
import type { TodoClientEffects } from '../todoClientEffects.js';
import type { TodoClientGateways } from '../todoClientGateways.js';
import type { EditedTodoChangedBag, EditedTodoChangedOutcome } from '../todoClientTypes.js';
import { BAG_VERSION } from '../todoClientTypes.js';

const MODULE = 'todoClient';
const COMMAND = 'editedTodoChanged';

export type EditedTodoChangedDeps = Runtime & SimulationFlag & DevExecuteFlag & {
    lookups: TodoClientLookups
    effects: TodoClientEffects
    gateways: TodoClientGateways
    journal: Journal
    spawn: Spawn
    transaction: Transaction
    modules: TodoClientModules
};

export type EditedTodoChangedCallOptions = {
    id?: string
    timestamp?: string
};

export async function editedTodoChanged(
    description: string,
    deps: EditedTodoChangedDeps,
    options?: EditedTodoChangedCallOptions
): Promise<void> {
    const bag: EditedTodoChangedBag = {
        id: options?.id ?? deps.uuid(),
        timestamp: options?.timestamp ?? deps.now(),
        bagVersion: BAG_VERSION,
        description,
    };
    return executeEditedTodoChanged(bag, deps);
}

export async function executeEditedTodoChanged(
    bag: EditedTodoChangedBag,
    deps: EditedTodoChangedDeps
): Promise<void> {
    return deps.transaction.run('todoClient.editedTodoChanged', () => runEditedTodoChanged(bag, deps));
}

async function runEditedTodoChanged(
    bag: EditedTodoChangedBag,
    deps: EditedTodoChangedDeps
): Promise<void> {
    let stage: JournalStage = 'beforePins';
    let outcome: EditedTodoChangedOutcome;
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
        outcome = await editedTodoChangedFunctions.resolveOutcome(bag, deps.lookups);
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
        await applyEditedTodoChangedEffects(outcome, bag, deps.effects);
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

export async function applyEditedTodoChangedEffects(outcome: EditedTodoChangedOutcome, bag: EditedTodoChangedBag, effects: TodoClientEffects): Promise<void> {
    if (outcome === 'success') {
        requireBagFields(bag, ['description'] as const);
        await effects.setEditedDescription({
            description: bag.description,
        });
        return;
    }
    const _exhaustive: never = outcome;
    throw new Error(`Unhandled outcome '${_exhaustive}'`);
}
