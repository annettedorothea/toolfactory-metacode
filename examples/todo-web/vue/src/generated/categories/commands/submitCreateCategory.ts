import { APP_VERSION, type Journal, type JournalStage } from '../../journal/journal.js';
import { requireBagFields } from '../../utils/requireBagFields.js';
import { bagForJournal } from '../../utils/bagForJournal.js';
import type { Runtime, SimulationFlag, DevExecuteFlag } from '../../utils/runtime.js';
import type { Spawn } from '../../utils/spawn.js';
import type { Transaction } from '../../utils/transaction.js';
import { submitCreateCategoryFunctions } from '../../../categories/submitCreateCategoryFunctions.js';
import type { CategoriesModules } from '../categoriesApi.js';
import type { CategoriesLookups } from '../categoriesLookups.js';
import type { CategoriesEffects } from '../categoriesEffects.js';
import type { CategoriesGateways } from '../categoriesGateways.js';
import type { SubmitCreateCategoryBag, SubmitCreateCategoryOutcome } from '../categoriesTypes.js';
import { BAG_VERSION } from '../categoriesTypes.js';

const MODULE = 'categories';
const COMMAND = 'submitCreateCategory';

export type SubmitCreateCategoryDeps = Runtime & SimulationFlag & DevExecuteFlag & {
    lookups: CategoriesLookups
    effects: CategoriesEffects
    gateways: CategoriesGateways
    journal: Journal
    spawn: Spawn
    transaction: Transaction
    modules: CategoriesModules
};

export type SubmitCreateCategoryCallOptions = {
    id?: string
    timestamp?: string
    credential?: string
};

export async function submitCreateCategory(
    name: string,
    filter: string,
    deps: SubmitCreateCategoryDeps,
    options?: SubmitCreateCategoryCallOptions
): Promise<void> {
    const bag: SubmitCreateCategoryBag = {
        id: options?.id ?? deps.uuid(),
        timestamp: options?.timestamp ?? deps.now(),
        bagVersion: BAG_VERSION,
        credential: options?.credential,
        name,
        filter,
    };
    return executeSubmitCreateCategory(bag, deps);
}

export async function executeSubmitCreateCategory(
    bag: SubmitCreateCategoryBag,
    deps: SubmitCreateCategoryDeps
): Promise<void> {
    return deps.transaction.run('categories.submitCreateCategory', () => runSubmitCreateCategory(bag, deps));
}

async function runSubmitCreateCategory(
    bag: SubmitCreateCategoryBag,
    deps: SubmitCreateCategoryDeps
): Promise<void> {
    let stage: JournalStage = 'beforePins';
    let outcome: SubmitCreateCategoryOutcome;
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
            if (bag.created === undefined) {
                throw new Error('simulation: missing gateway stub created');
            }
        } else {
            if (bag.created !== undefined) {
                throw new Error('gateway stub present but simulation is off: created');
            }
            bag.created = await deps.gateways.apiCreateCategory(bag.name!);
        }
        await submitCreateCategoryFunctions.setCategoryId(bag, deps.lookups);
        await submitCreateCategoryFunctions.setCategoryName(bag, deps.lookups);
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
        await submitCreateCategoryFunctions.setCategories(bag, deps.lookups);

        stage = 'afterResolve';
        outcome = await submitCreateCategoryFunctions.resolveOutcome(bag, deps.lookups);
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
        await applySubmitCreateCategoryEffects(outcome, bag, deps.effects);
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
        if (outcome === 'success') {
            await deps.modules.todos.reloadTodos({ categoryId: bag.categoryId!, categoryName: bag.categoryName!, filter: bag.filter! });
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
    if (outcome === 'success') {
            return;
    }
    const _exhaustive: never = outcome;
    throw new Error(`Unhandled outcome '${_exhaustive}'`);
}

export async function applySubmitCreateCategoryEffects(outcome: SubmitCreateCategoryOutcome, bag: SubmitCreateCategoryBag, effects: CategoriesEffects): Promise<void> {
    if (outcome === 'success') {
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
