import { APP_VERSION, type Journal, type JournalStage } from '../../journal/journal.js';
import { requireBagFields } from '../../utils/requireBagFields.js';
import type { Runtime, SimulationFlag, DevExecuteFlag } from '../../utils/runtime.js';
import type { Spawn } from '../../utils/spawn.js';
import type { Transaction } from '../../utils/transaction.js';
import { removeCategoryFunctions } from '../../../todoClient/removeCategoryFunctions.js';
import type { TodoClientModules } from '../todoClientApi.js';
import type { TodoClientLookups } from '../todoClientLookups.js';
import type { TodoClientEffects } from '../todoClientEffects.js';
import type { TodoClientGateways } from '../todoClientGateways.js';
import type { RemoveCategoryBag, RemoveCategoryOutcome } from '../todoClientTypes.js';
import { BAG_VERSION } from '../todoClientTypes.js';

const MODULE = 'todoClient';
const COMMAND = 'removeCategory';

export type RemoveCategoryDeps = Runtime & SimulationFlag & DevExecuteFlag & {
    lookups: TodoClientLookups
    effects: TodoClientEffects
    gateways: TodoClientGateways
    journal: Journal
    spawn: Spawn
    transaction: Transaction
    modules: TodoClientModules
};

export type RemoveCategoryCallOptions = {
    id?: string
    timestamp?: string
};

export async function removeCategory(
    targetCategoryId: string,
    activeCategoryId: string,
    filter: string,
    deps: RemoveCategoryDeps,
    options?: RemoveCategoryCallOptions
): Promise<void> {
    const bag: RemoveCategoryBag = {
        id: options?.id ?? deps.uuid(),
        timestamp: options?.timestamp ?? deps.now(),
        bagVersion: BAG_VERSION,
        targetCategoryId,
        activeCategoryId,
        filter,
    };
    return executeRemoveCategory(bag, deps);
}

export async function executeRemoveCategory(
    bag: RemoveCategoryBag,
    deps: RemoveCategoryDeps
): Promise<void> {
    return deps.transaction.run('todoClient.removeCategory', () => runRemoveCategory(bag, deps));
}

async function runRemoveCategory(
    bag: RemoveCategoryBag,
    deps: RemoveCategoryDeps
): Promise<void> {
    let stage: JournalStage = 'beforePins';
    let outcome: RemoveCategoryOutcome;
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

        if (deps.simulation) {
            if (bag.deleted === undefined) {
                throw new Error('simulation: missing gateway stub deleted');
            }
        } else {
            if (bag.deleted !== undefined) {
                throw new Error('gateway stub present but simulation is off: deleted');
            }
            bag.deleted = await deps.gateways.apiDeleteCategory(bag.categoryId!);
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
        await removeCategoryFunctions.setCategories(bag, deps.lookups);
        await removeCategoryFunctions.setCategoryId(bag, deps.lookups);
        await removeCategoryFunctions.setCategoryName(bag, deps.lookups);
        if (deps.simulation) {
            if (bag.todosResult === undefined) {
                throw new Error('simulation: missing gateway stub todosResult');
            }
        } else {
            if (bag.todosResult !== undefined) {
                throw new Error('gateway stub present but simulation is off: todosResult');
            }
            bag.todosResult = await deps.gateways.fetchTodos(bag.categoryId!);
        }
        await removeCategoryFunctions.setTodoList(bag, deps.lookups);

        stage = 'afterResolve';
        outcome = await removeCategoryFunctions.resolveOutcome(bag, deps.lookups);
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
        await applyRemoveCategoryEffects(outcome, bag, deps.effects);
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

export async function applyRemoveCategoryEffects(outcome: RemoveCategoryOutcome, bag: RemoveCategoryBag, effects: TodoClientEffects): Promise<void> {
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
        requireBagFields(bag, ['todoList'] as const);
        await effects.setTodos({
            todoList: bag.todoList,
        });
        return;
    }
    const _exhaustive: never = outcome;
    throw new Error(`Unhandled outcome '${_exhaustive}'`);
}
