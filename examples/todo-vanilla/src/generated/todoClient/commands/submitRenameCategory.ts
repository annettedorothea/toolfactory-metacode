import { APP_VERSION, type Journal, type JournalStage } from '../../journal/journal.js';
import { requireBagFields } from '../../utils/requireBagFields.js';
import type { Runtime, SimulationFlag, DevExecuteFlag } from '../../utils/runtime.js';
import type { Spawn } from '../../utils/spawn.js';
import type { Transaction } from '../../utils/transaction.js';
import { submitRenameCategoryFunctions } from '../../../todoClient/submitRenameCategoryFunctions.js';
import type { TodoClientModules } from '../todoClientApi.js';
import type { TodoClientLookups } from '../todoClientLookups.js';
import type { TodoClientEffects } from '../todoClientEffects.js';
import type { TodoClientGateways } from '../todoClientGateways.js';
import type { SubmitRenameCategoryBag, SubmitRenameCategoryOutcome } from '../todoClientTypes.js';
import { BAG_VERSION } from '../todoClientTypes.js';

const MODULE = 'todoClient';
const COMMAND = 'submitRenameCategory';

export type SubmitRenameCategoryDeps = Runtime & SimulationFlag & DevExecuteFlag & {
    lookups: TodoClientLookups
    effects: TodoClientEffects
    gateways: TodoClientGateways
    journal: Journal
    spawn: Spawn
    transaction: Transaction
    modules: TodoClientModules
};

export type SubmitRenameCategoryCallOptions = {
    id?: string
    timestamp?: string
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
    return deps.transaction.run('todoClient.submitRenameCategory', () => runSubmitRenameCategory(bag, deps));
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
        await submitRenameCategoryFunctions.setTodoList(bag, deps.lookups);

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
            bag,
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
    if (outcome === 'conflict') {
            return;
    }
    if (outcome === 'success') {
            return;
    }
    const _exhaustive: never = outcome;
    throw new Error(`Unhandled outcome '${_exhaustive}'`);
}

export async function applySubmitRenameCategoryEffects(outcome: SubmitRenameCategoryOutcome, bag: SubmitRenameCategoryBag, effects: TodoClientEffects): Promise<void> {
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
        requireBagFields(bag, ['todoList'] as const);
        await effects.setTodos({
            todoList: bag.todoList,
        });
        return;
    }
    const _exhaustive: never = outcome;
    throw new Error(`Unhandled outcome '${_exhaustive}'`);
}
