import { APP_VERSION, type Journal, type JournalStage } from '../../journal/journal.js';
import type { Runtime, SimulationFlag, DevExecuteFlag } from '../../utils/runtime.js';
import type { Spawn } from '../../utils/spawn.js';
import type { Transaction } from '../../utils/transaction.js';
import { editedCategoryKeyPressedFunctions } from '../../../todoClient/editedCategoryKeyPressedFunctions.js';
import type { TodoClientModules } from '../todoClientApi.js';
import type { TodoClientLookups } from '../todoClientLookups.js';
import type { TodoClientEffects } from '../todoClientEffects.js';
import type { TodoClientGateways } from '../todoClientGateways.js';
import type { EditedCategoryKeyPressedBag, EditedCategoryKeyPressedOutcome } from '../todoClientTypes.js';
import { BAG_VERSION } from '../todoClientTypes.js';

const MODULE = 'todoClient';
const COMMAND = 'editedCategoryKeyPressed';

export type EditedCategoryKeyPressedDeps = Runtime & SimulationFlag & DevExecuteFlag & {
    lookups: TodoClientLookups
    effects: TodoClientEffects
    gateways: TodoClientGateways
    journal: Journal
    spawn: Spawn
    transaction: Transaction
    modules: TodoClientModules
};

export type EditedCategoryKeyPressedCallOptions = {
    id?: string
    timestamp?: string
};

export async function editedCategoryKeyPressed(
    keyCode: number,
    targetCategoryId: string,
    name: string,
    activeCategoryId: string,
    filter: string,
    deps: EditedCategoryKeyPressedDeps,
    options?: EditedCategoryKeyPressedCallOptions
): Promise<void> {
    const bag: EditedCategoryKeyPressedBag = {
        id: options?.id ?? deps.uuid(),
        timestamp: options?.timestamp ?? deps.now(),
        bagVersion: BAG_VERSION,
        keyCode,
        targetCategoryId,
        name,
        activeCategoryId,
        filter,
    };
    return executeEditedCategoryKeyPressed(bag, deps);
}

export async function executeEditedCategoryKeyPressed(
    bag: EditedCategoryKeyPressedBag,
    deps: EditedCategoryKeyPressedDeps
): Promise<void> {
    return deps.transaction.run('todoClient.editedCategoryKeyPressed', () => runEditedCategoryKeyPressed(bag, deps));
}

async function runEditedCategoryKeyPressed(
    bag: EditedCategoryKeyPressedBag,
    deps: EditedCategoryKeyPressedDeps
): Promise<void> {
    let stage: JournalStage = 'beforePins';
    let outcome: EditedCategoryKeyPressedOutcome;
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
        outcome = await editedCategoryKeyPressedFunctions.resolveOutcome(bag, deps.lookups);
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
        await applyEditedCategoryKeyPressedEffects(outcome, bag, deps.effects);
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
        if (outcome === 'enter') {
            await deps.modules.todoClient.renameCategory({ targetCategoryId: bag.targetCategoryId!, name: bag.name!, activeCategoryId: bag.activeCategoryId!, filter: bag.filter! });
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
    if (outcome === 'enter') {
            return;
    }
    if (outcome === 'esc') {
            return;
    }
    if (outcome === 'other') {
            return;
    }
    const _exhaustive: never = outcome;
    throw new Error(`Unhandled outcome '${_exhaustive}'`);
}

export async function applyEditedCategoryKeyPressedEffects(outcome: EditedCategoryKeyPressedOutcome, _bag: EditedCategoryKeyPressedBag, effects: TodoClientEffects): Promise<void> {
    if (outcome === 'enter') {
        return;
    }
    if (outcome === 'esc') {
        await effects.endCategoryEdit();
        return;
    }
    if (outcome === 'other') {
        return;
    }
    const _exhaustive: never = outcome;
    throw new Error(`Unhandled outcome '${_exhaustive}'`);
}
