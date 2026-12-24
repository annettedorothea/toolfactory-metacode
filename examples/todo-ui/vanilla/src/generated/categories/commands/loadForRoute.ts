import { journalWriter, type Journal } from '../../journal/journal.js';
import { requireBagFields } from '../../utils/requireBagFields.js';
import type { Runtime, DevExecuteFlag } from '../../utils/runtime.js';
import type { Spawn } from '../../utils/spawn.js';
import type { Transaction } from '../../utils/transaction.js';
import { loadForRouteFunctions } from '../../../categories/loadForRouteFunctions.js';
import type { CategoriesModules } from '../categoriesApi.js';
import type { CategoriesLookups } from '../categoriesLookups.js';
import type { CategoriesEffects } from '../categoriesEffects.js';
import type { CategoriesGateways } from '../categoriesGateways.js';
import type { LoadForRouteBag, LoadForRouteOutcome, CatchError } from '../categoriesTypes.js';
import { BAG_VERSION } from '../categoriesTypes.js';

const MODULE = 'categories';
const COMMAND = 'loadForRoute';

export type LoadForRouteDeps = Runtime & DevExecuteFlag & {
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
    const journal = journalWriter(deps, { module: MODULE, command: COMMAND }, bag);
    let outcome: LoadForRouteOutcome;
    try {
        await journal('start');
        await journal('pinned');

        if (bag.categoriesResult !== undefined) {
            if (!deps.devExecute) {
                throw new Error('gateway stub only allowed on /dev/execute: categoriesResult');
            }
        } else {
            bag.categoriesResult = await deps.gateways.fetchCategories();
        }
        bag.categories = bag.categoriesResult!.categories;
        await loadForRouteFunctions.computeCategoryId(bag);

        outcome = 'ok';
        await journal('resolved', { outcome });
        await applyLoadForRouteEffects(outcome, bag, deps.effects);
        await journal('done', { outcome });
        if (outcome === 'ok') {
            await deps.modules.todos.reloadTodos({}, { timestamp: bag.timestamp, credential: bag.credential });
            await deps.modules.todos.loadUserNames({}, { timestamp: bag.timestamp, credential: bag.credential });
            await deps.modules.commons.clearError({}, { timestamp: bag.timestamp, credential: bag.credential });
        }
    } catch (error) {
        try {
            await journal('failed', { error });
        } catch {
        }
        const caught: CatchError = {
            message: error instanceof Error ? error.message : String(error)
        };
        if (typeof error === 'object' && error !== null) {
            const caughtError = error as { status?: unknown; kind?: unknown; code?: unknown };
            if (typeof caughtError.status === 'number') {
                caught.status = caughtError.status;
            }
            if (typeof caughtError.kind === 'string') {
                caught.kind = caughtError.kind;
            }
            if (typeof caughtError.code === 'string' || typeof caughtError.code === 'number') {
                caught.code = String(caughtError.code);
            }
        }
        bag.error = caught;
        await deps.modules.commons.showError({ error: bag.error! }, { timestamp: bag.timestamp, credential: bag.credential });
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
