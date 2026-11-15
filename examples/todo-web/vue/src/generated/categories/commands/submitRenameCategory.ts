import { APP_VERSION, type Journal, type JournalStage } from '../../journal/journal.js';
import { requireBagFields } from '../../utils/requireBagFields.js';
import { bagForJournal } from '../../utils/bagForJournal.js';
import type { Runtime, SimulationFlag, DevExecuteFlag } from '../../utils/runtime.js';
import type { Spawn } from '../../utils/spawn.js';
import type { Transaction } from '../../utils/transaction.js';
import { submitRenameCategoryFunctions } from '../../../categories/submitRenameCategoryFunctions.js';
import type { CategoriesModules } from '../categoriesApi.js';
import type { CategoriesLookups } from '../categoriesLookups.js';
import type { CategoriesEffects } from '../categoriesEffects.js';
import type { CategoriesGateways } from '../categoriesGateways.js';
import type { SubmitRenameCategoryBag, SubmitRenameCategoryOutcome } from '../categoriesTypes.js';
import { BAG_VERSION } from '../categoriesTypes.js';

const MODULE = 'categories';
const COMMAND = 'submitRenameCategory';

export type SubmitRenameCategoryDeps = Runtime & SimulationFlag & DevExecuteFlag & {
    lookups: CategoriesLookups
    effects: CategoriesEffects
    gateways: CategoriesGateways
    journal: Journal
    spawn: Spawn
    transaction: Transaction
    modules: CategoriesModules
};

export type SubmitRenameCategoryCallOptions = {
    id?: string
    timestamp?: string
    credential?: string
};

export async function submitRenameCategory(
    targetCategoryId: string,
    name: string,
    activeCategoryId: string,
    filter: string,
    deps: SubmitRenameCategoryDeps,
    options?: SubmitRenameCategoryCallOptions
): Promise<void> {
    const bag: SubmitRenameCategoryBag = {
        id: options?.id ?? deps.uuid(),
        timestamp: options?.timestamp ?? deps.now(),
        bagVersion: BAG_VERSION,
        credential: options?.credential,
        targetCategoryId,
        name,
        activeCategoryId,
        filter,
    };
    return executeSubmitRenameCategory(bag, deps);
}

export async function executeSubmitRenameCategory(
    bag: SubmitRenameCategoryBag,
    deps: SubmitRenameCategoryDeps
): Promise<void> {
    return deps.transaction.run('categories.submitRenameCategory', () => runSubmitRenameCategory(bag, deps));
}

async function runSubmitRenameCategory(
    bag: SubmitRenameCategoryBag,
    deps: SubmitRenameCategoryDeps
): Promise<void> {
    let stage: JournalStage = 'beforePins';
    let outcome: SubmitRenameCategoryOutcome;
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

        await submitRenameCategoryFunctions.setCategoryId(bag, deps.lookups);
        if (deps.simulation) {
            if (bag.updateResult === undefined) {
                throw new Error('simulation: missing gateway stub updateResult');
            }
        } else {
            if (bag.updateResult !== undefined) {
                throw new Error('gateway stub present but simulation is off: updateResult');
            }
            bag.updateResult = await deps.gateways.apiUpdateCategory(bag.categoryId!, bag.name!);
        }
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
        await submitRenameCategoryFunctions.setCategories(bag, deps.lookups);
        await submitRenameCategoryFunctions.setCategoryName(bag, deps.lookups);

        stage = 'afterResolve';
        outcome = await submitRenameCategoryFunctions.resolveOutcome(bag, deps.lookups);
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
        await applySubmitRenameCategoryEffects(outcome, bag, deps.effects);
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
    if (outcome === 'conflict') {
            return;
    }
    if (outcome === 'success') {
            return;
    }
    const _exhaustive: never = outcome;
    throw new Error(`Unhandled outcome '${_exhaustive}'`);
}

export async function applySubmitRenameCategoryEffects(outcome: SubmitRenameCategoryOutcome, bag: SubmitRenameCategoryBag, effects: CategoriesEffects): Promise<void> {
    if (outcome === 'conflict') {
        return;
    }
    if (outcome === 'success') {
        await effects.endCategoryEdit();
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
