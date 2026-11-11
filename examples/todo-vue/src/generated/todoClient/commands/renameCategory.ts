import { APP_VERSION, type Journal, type JournalStage } from '../../journal/journal.js';
import type { Runtime, SimulationFlag, DevExecuteFlag } from '../../utils/runtime.js';
import type { Spawn } from '../../utils/spawn.js';
import type { Transaction } from '../../utils/transaction.js';
import { renameCategoryFunctions } from '../../../todoClient/renameCategoryFunctions.js';
import type { TodoClientModules } from '../todoClientApi.js';
import type { TodoClientLookups } from '../todoClientLookups.js';
import type { TodoClientEffects } from '../todoClientEffects.js';
import type { TodoClientGateways } from '../todoClientGateways.js';
import type { RenameCategoryBag, RenameCategoryOutcome } from '../todoClientTypes.js';
import { BAG_VERSION } from '../todoClientTypes.js';

const MODULE = 'todoClient';
const COMMAND = 'renameCategory';

export type RenameCategoryDeps = Runtime & SimulationFlag & DevExecuteFlag & {
    lookups: TodoClientLookups
    effects: TodoClientEffects
    gateways: TodoClientGateways
    journal: Journal
    spawn: Spawn
    transaction: Transaction
    modules: TodoClientModules
};

export type RenameCategoryCallOptions = {
    id?: string
    timestamp?: string
};

export async function renameCategory(
    targetCategoryId: string,
    name: string,
    activeCategoryId: string,
    filter: string,
    deps: RenameCategoryDeps,
    options?: RenameCategoryCallOptions
): Promise<void> {
    const bag: RenameCategoryBag = {
        id: options?.id ?? deps.uuid(),
        timestamp: options?.timestamp ?? deps.now(),
        bagVersion: BAG_VERSION,
        targetCategoryId,
        name,
        activeCategoryId,
        filter,
    };
    return executeRenameCategory(bag, deps);
}

export async function executeRenameCategory(
    bag: RenameCategoryBag,
    deps: RenameCategoryDeps
): Promise<void> {
    return deps.transaction.run('todoClient.renameCategory', () => runRenameCategory(bag, deps));
}

async function runRenameCategory(
    bag: RenameCategoryBag,
    deps: RenameCategoryDeps
): Promise<void> {
    let stage: JournalStage = 'beforePins';
    let outcome: RenameCategoryOutcome;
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
        outcome = await renameCategoryFunctions.resolveOutcome(bag, deps.lookups);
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
        await applyRenameCategoryEffects(outcome, bag, deps.effects);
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
            await deps.modules.todoClient.submitRenameCategory({ targetCategoryId: bag.targetCategoryId!, name: bag.name!, activeCategoryId: bag.activeCategoryId!, filter: bag.filter! });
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
    if (outcome === 'empty') {
            return;
    }
    if (outcome === 'success') {
            return;
    }
    const _exhaustive: never = outcome;
    throw new Error(`Unhandled outcome '${_exhaustive}'`);
}

export async function applyRenameCategoryEffects(outcome: RenameCategoryOutcome, _bag: RenameCategoryBag, effects: TodoClientEffects): Promise<void> {
    if (outcome === 'empty') {
        await effects.endCategoryEdit();
        return;
    }
    if (outcome === 'success') {
        return;
    }
    const _exhaustive: never = outcome;
    throw new Error(`Unhandled outcome '${_exhaustive}'`);
}
