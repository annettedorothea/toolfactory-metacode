import { APP_VERSION, type Journal, type JournalStage } from '../../journal/journal.js';
import type { Runtime, SimulationFlag, DevExecuteFlag } from '../../utils/runtime.js';
import type { Spawn } from '../../utils/spawn.js';
import type { Transaction } from '../../utils/transaction.js';
import { newCategoryKeyPressedFunctions } from '../../../categories/newCategoryKeyPressedFunctions.js';
import type { CategoriesModules } from '../categoriesApi.js';
import type { CategoriesLookups } from '../categoriesLookups.js';
import type { CategoriesEffects } from '../categoriesEffects.js';
import type { CategoriesGateways } from '../categoriesGateways.js';
import type { NewCategoryKeyPressedBag, NewCategoryKeyPressedOutcome } from '../categoriesTypes.js';
import { BAG_VERSION } from '../categoriesTypes.js';

const MODULE = 'categories';
const COMMAND = 'newCategoryKeyPressed';

export type NewCategoryKeyPressedDeps = Runtime & SimulationFlag & DevExecuteFlag & {
    lookups: CategoriesLookups
    effects: CategoriesEffects
    gateways: CategoriesGateways
    journal: Journal
    spawn: Spawn
    transaction: Transaction
    modules: CategoriesModules
};

export type NewCategoryKeyPressedCallOptions = {
    id?: string
    timestamp?: string
};

export async function newCategoryKeyPressed(
    keyCode: number,
    name: string,
    filter: string,
    deps: NewCategoryKeyPressedDeps,
    options?: NewCategoryKeyPressedCallOptions
): Promise<void> {
    const bag: NewCategoryKeyPressedBag = {
        id: options?.id ?? deps.uuid(),
        timestamp: options?.timestamp ?? deps.now(),
        bagVersion: BAG_VERSION,
        keyCode,
        name,
        filter,
    };
    return executeNewCategoryKeyPressed(bag, deps);
}

export async function executeNewCategoryKeyPressed(
    bag: NewCategoryKeyPressedBag,
    deps: NewCategoryKeyPressedDeps
): Promise<void> {
    return deps.transaction.run('categories.newCategoryKeyPressed', () => runNewCategoryKeyPressed(bag, deps));
}

async function runNewCategoryKeyPressed(
    bag: NewCategoryKeyPressedBag,
    deps: NewCategoryKeyPressedDeps
): Promise<void> {
    let stage: JournalStage = 'beforePins';
    let outcome: NewCategoryKeyPressedOutcome;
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
        outcome = await newCategoryKeyPressedFunctions.resolveOutcome(bag, deps.lookups);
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
        await applyNewCategoryKeyPressedEffects(outcome, bag, deps.effects);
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
            await deps.modules.categories.createCategory({ name: bag.name!, filter: bag.filter! });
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

export async function applyNewCategoryKeyPressedEffects(outcome: NewCategoryKeyPressedOutcome, _bag: NewCategoryKeyPressedBag, effects: CategoriesEffects): Promise<void> {
    if (outcome === 'enter') {
        return;
    }
    if (outcome === 'esc') {
        await effects.clearCategoryDraft();
        return;
    }
    if (outcome === 'other') {
        return;
    }
    const _exhaustive: never = outcome;
    throw new Error(`Unhandled outcome '${_exhaustive}'`);
}
