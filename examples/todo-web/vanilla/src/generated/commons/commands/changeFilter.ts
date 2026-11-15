import { APP_VERSION, type Journal, type JournalStage } from '../../journal/journal.js';
import { requireBagFields } from '../../utils/requireBagFields.js';
import { bagForJournal } from '../../utils/bagForJournal.js';
import type { Runtime, SimulationFlag, DevExecuteFlag } from '../../utils/runtime.js';
import type { Spawn } from '../../utils/spawn.js';
import type { Transaction } from '../../utils/transaction.js';
import { changeFilterFunctions } from '../../../commons/changeFilterFunctions.js';
import type { CommonsModules } from '../commonsApi.js';
import type { CommonsLookups } from '../commonsLookups.js';
import type { CommonsEffects } from '../commonsEffects.js';
import type { CommonsGateways } from '../commonsGateways.js';
import type { ChangeFilterBag, ChangeFilterOutcome } from '../commonsTypes.js';
import { BAG_VERSION } from '../commonsTypes.js';

const MODULE = 'commons';
const COMMAND = 'changeFilter';

export type ChangeFilterDeps = Runtime & SimulationFlag & DevExecuteFlag & {
    lookups: CommonsLookups
    effects: CommonsEffects
    gateways: CommonsGateways
    journal: Journal
    spawn: Spawn
    transaction: Transaction
    modules: CommonsModules
};

export type ChangeFilterCallOptions = {
    id?: string
    timestamp?: string
    credential?: string
};

export async function changeFilter(
    categoryId: string,
    categoryName: string,
    filter: string,
    deps: ChangeFilterDeps,
    options?: ChangeFilterCallOptions
): Promise<void> {
    const bag: ChangeFilterBag = {
        id: options?.id ?? deps.uuid(),
        timestamp: options?.timestamp ?? deps.now(),
        bagVersion: BAG_VERSION,
        credential: options?.credential,
        categoryId,
        categoryName,
        filter,
    };
    return executeChangeFilter(bag, deps);
}

export async function executeChangeFilter(
    bag: ChangeFilterBag,
    deps: ChangeFilterDeps
): Promise<void> {
    return deps.transaction.run('commons.changeFilter', () => runChangeFilter(bag, deps));
}

async function runChangeFilter(
    bag: ChangeFilterBag,
    deps: ChangeFilterDeps
): Promise<void> {
    let stage: JournalStage = 'beforePins';
    let outcome: ChangeFilterOutcome;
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
        outcome = await changeFilterFunctions.resolveOutcome(bag, deps.lookups);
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
        await applyChangeFilterEffects(outcome, bag, deps.effects);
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

export async function applyChangeFilterEffects(outcome: ChangeFilterOutcome, bag: ChangeFilterBag, effects: CommonsEffects): Promise<void> {
    if (outcome === 'success') {
        requireBagFields(bag, ['categoryId', 'categoryName', 'filter'] as const);
        await effects.setRoute({
            categoryId: bag.categoryId,
            categoryName: bag.categoryName,
            filter: bag.filter,
        });
        return;
    }
    const _exhaustive: never = outcome;
    throw new Error(`Unhandled outcome '${_exhaustive}'`);
}
