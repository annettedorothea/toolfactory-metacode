import { APP_VERSION, type Journal, type JournalStage } from '../../journal/journal.js';
import { requireBagFields } from '../../utils/requireBagFields.js';
import { bagForJournal } from '../../utils/bagForJournal.js';
import type { Runtime, SimulationFlag, DevExecuteFlag } from '../../utils/runtime.js';
import type { Spawn } from '../../utils/spawn.js';
import type { Transaction } from '../../utils/transaction.js';
import { loadForRouteFunctions } from '../../../categories/loadForRouteFunctions.js';
import type { CategoriesModules } from '../categoriesApi.js';
import type { CategoriesLookups } from '../categoriesLookups.js';
import type { CategoriesEffects } from '../categoriesEffects.js';
import type { CategoriesGateways } from '../categoriesGateways.js';
import type { LoadForRouteBag, LoadForRouteOutcome } from '../categoriesTypes.js';
import { BAG_VERSION } from '../categoriesTypes.js';

const MODULE = 'categories';
const COMMAND = 'loadForRoute';

export type LoadForRouteDeps = Runtime & SimulationFlag & DevExecuteFlag & {
    lookups: CategoriesLookups
    effects: CategoriesEffects
    gateways: CategoriesGateways
    journal: Journal
    spawn: Spawn
    transaction: Transaction
    modules: CategoriesModules
};

export type LoadForRouteCallOptions = {
    id?: string
    timestamp?: string
    credential?: string
};

export async function loadForRoute(
    categoryName: string,
    filter: string,
    deps: LoadForRouteDeps,
    options?: LoadForRouteCallOptions
): Promise<void> {
    const bag: LoadForRouteBag = {
        id: options?.id ?? deps.uuid(),
        timestamp: options?.timestamp ?? deps.now(),
        bagVersion: BAG_VERSION,
        credential: options?.credential,
        categoryName,
        filter,
    };
    return executeLoadForRoute(bag, deps);
}

export async function executeLoadForRoute(
    bag: LoadForRouteBag,
    deps: LoadForRouteDeps
): Promise<void> {
    return deps.transaction.run('categories.loadForRoute', () => runLoadForRoute(bag, deps));
}

async function runLoadForRoute(
    bag: LoadForRouteBag,
    deps: LoadForRouteDeps
): Promise<void> {
    let stage: JournalStage = 'beforePins';
    let outcome: LoadForRouteOutcome;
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

        if (deps.simulation) {
            if (bag.categoriesResult === undefined) {
                throw new Error('simulation: missing gateway stub categoriesResult');
            }
        } else {
            if (bag.categoriesResult !== undefined) {
                throw new Error('gateway stub present but simulation is off: categoriesResult');
            }
            bag.categoriesResult = await deps.gateways.fetchCategories();
        }
        await loadForRouteFunctions.setCategories(bag, deps.lookups);
        await loadForRouteFunctions.setCategoryId(bag, deps.lookups);

        stage = 'afterResolve';
        outcome = await loadForRouteFunctions.resolveOutcome(bag, deps.lookups);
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
        await applyLoadForRouteEffects(outcome, bag, deps.effects);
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
        if (outcome === 'ok') {
            await deps.modules.todos.reloadTodos({ categoryId: bag.categoryId!, categoryName: bag.categoryName!, filter: bag.filter! });
            await deps.modules.todos.loadUserNames({});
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
    if (outcome === 'ok') {
            return;
    }
    const _exhaustive: never = outcome;
    throw new Error(`Unhandled outcome '${_exhaustive}'`);
}

export async function applyLoadForRouteEffects(outcome: LoadForRouteOutcome, bag: LoadForRouteBag, effects: CategoriesEffects): Promise<void> {
    if (outcome === 'ok') {
        requireBagFields(bag, ['categories'] as const);
        await effects.setCategories({
            categories: bag.categories,
        });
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
