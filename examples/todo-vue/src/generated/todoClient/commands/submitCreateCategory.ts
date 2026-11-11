import { APP_VERSION, type Journal, type JournalStage } from '../../journal/journal.js';
import { requireBagFields } from '../../utils/requireBagFields.js';
import type { Runtime, SimulationFlag, DevExecuteFlag } from '../../utils/runtime.js';
import type { Spawn } from '../../utils/spawn.js';
import type { Transaction } from '../../utils/transaction.js';
import { submitCreateCategoryFunctions } from '../../../todoClient/submitCreateCategoryFunctions.js';
import type { TodoClientModules } from '../todoClientApi.js';
import type { TodoClientLookups } from '../todoClientLookups.js';
import type { TodoClientEffects } from '../todoClientEffects.js';
import type { TodoClientGateways } from '../todoClientGateways.js';
import type { SubmitCreateCategoryBag, SubmitCreateCategoryOutcome } from '../todoClientTypes.js';
import { BAG_VERSION } from '../todoClientTypes.js';

const MODULE = 'todoClient';
const COMMAND = 'submitCreateCategory';

export type SubmitCreateCategoryDeps = Runtime & SimulationFlag & DevExecuteFlag & {
    lookups: TodoClientLookups
    effects: TodoClientEffects
    gateways: TodoClientGateways
    journal: Journal
    spawn: Spawn
    transaction: Transaction
    modules: TodoClientModules
};

export type SubmitCreateCategoryCallOptions = {
    id?: string
    timestamp?: string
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
        name,
        filter,
    };
    return executeSubmitCreateCategory(bag, deps);
}

export async function executeSubmitCreateCategory(
    bag: SubmitCreateCategoryBag,
    deps: SubmitCreateCategoryDeps
): Promise<void> {
    return deps.transaction.run('todoClient.submitCreateCategory', () => runSubmitCreateCategory(bag, deps));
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
        await submitCreateCategoryFunctions.setTodoList(bag, deps.lookups);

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
            bag,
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

export async function applySubmitCreateCategoryEffects(outcome: SubmitCreateCategoryOutcome, bag: SubmitCreateCategoryBag, effects: TodoClientEffects): Promise<void> {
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
