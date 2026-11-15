import { APP_VERSION, type Journal, type JournalStage } from '../../journal/journal.js';
import { bagForJournal } from '../../utils/bagForJournal.js';
import type { Runtime, SimulationFlag, DevExecuteFlag } from '../../utils/runtime.js';
import type { Spawn } from '../../utils/spawn.js';
import type { Transaction } from '../../utils/transaction.js';
import { editedCategoryKeyPressedFunctions } from '../../../categories/editedCategoryKeyPressedFunctions.js';
import type { CategoriesModules } from '../categoriesApi.js';
import type { CategoriesLookups } from '../categoriesLookups.js';
import type { CategoriesEffects } from '../categoriesEffects.js';
import type { CategoriesGateways } from '../categoriesGateways.js';
import type { EditedCategoryKeyPressedBag, EditedCategoryKeyPressedOutcome } from '../categoriesTypes.js';
import { BAG_VERSION } from '../categoriesTypes.js';

const MODULE = 'categories';
const COMMAND = 'editedCategoryKeyPressed';

export type EditedCategoryKeyPressedDeps = Runtime & SimulationFlag & DevExecuteFlag & {
    lookups: CategoriesLookups
    effects: CategoriesEffects
    gateways: CategoriesGateways
    journal: Journal
    spawn: Spawn
    transaction: Transaction
    modules: CategoriesModules
};

export type EditedCategoryKeyPressedCallOptions = {
    id?: string
    timestamp?: string
    credential?: string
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
        credential: options?.credential,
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
    return deps.transaction.run('categories.editedCategoryKeyPressed', () => runEditedCategoryKeyPressed(bag, deps));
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
        outcome = await editedCategoryKeyPressedFunctions.resolveOutcome(bag, deps.lookups);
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
            bag: bagForJournal(bag, deps),
            outcome,
        });
        if (outcome === 'enter') {
            await deps.modules.categories.renameCategory({ targetCategoryId: bag.targetCategoryId!, name: bag.name!, activeCategoryId: bag.activeCategoryId!, filter: bag.filter! });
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
                bag: bagForJournal(bag, deps),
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

export async function applyEditedCategoryKeyPressedEffects(outcome: EditedCategoryKeyPressedOutcome, _bag: EditedCategoryKeyPressedBag, effects: CategoriesEffects): Promise<void> {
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
