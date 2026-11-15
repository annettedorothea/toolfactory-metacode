import { APP_VERSION, type Journal, type JournalStage } from '../../journal/journal.js';
import { bagForJournal } from '../../utils/bagForJournal.js';
import type { Runtime, SimulationFlag, DevExecuteFlag } from '../../utils/runtime.js';
import type { Spawn } from '../../utils/spawn.js';
import type { Transaction } from '../../utils/transaction.js';
import { updateTodoFunctions } from '../../../todos/updateTodoFunctions.js';
import type { TodosModules } from '../todosApi.js';
import type { TodosLookups } from '../todosLookups.js';
import type { TodosEffects } from '../todosEffects.js';
import type { TodosGateways } from '../todosGateways.js';
import type { UpdateTodoBag, UpdateTodoOutcome } from '../todosTypes.js';
import { BAG_VERSION } from '../todosTypes.js';

const MODULE = 'todos';
const COMMAND = 'updateTodo';

export type UpdateTodoDeps = Runtime & SimulationFlag & DevExecuteFlag & {
    lookups: TodosLookups
    effects: TodosEffects
    gateways: TodosGateways
    journal: Journal
    spawn: Spawn
    transaction: Transaction
    modules: TodosModules
};

export type UpdateTodoCallOptions = {
    id?: string
    timestamp?: string
    credential?: string
};

export async function updateTodo(
    todoId: string,
    description: string,
    dueDate: string,
    categoryId: string,
    categoryName: string,
    filter: string,
    deps: UpdateTodoDeps,
    options?: UpdateTodoCallOptions
): Promise<void> {
    const bag: UpdateTodoBag = {
        id: options?.id ?? deps.uuid(),
        timestamp: options?.timestamp ?? deps.now(),
        bagVersion: BAG_VERSION,
        credential: options?.credential,
        todoId,
        description,
        dueDate,
        categoryId,
        categoryName,
        filter,
    };
    return executeUpdateTodo(bag, deps);
}

export async function executeUpdateTodo(
    bag: UpdateTodoBag,
    deps: UpdateTodoDeps
): Promise<void> {
    return deps.transaction.run('todos.updateTodo', () => runUpdateTodo(bag, deps));
}

async function runUpdateTodo(
    bag: UpdateTodoBag,
    deps: UpdateTodoDeps
): Promise<void> {
    let stage: JournalStage = 'beforePins';
    let outcome: UpdateTodoOutcome;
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
        outcome = await updateTodoFunctions.resolveOutcome(bag, deps.lookups);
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
        await applyUpdateTodoEffects(outcome, bag, deps.effects);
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
            await deps.modules.todos.submitUpdateTodo({ todoId: bag.todoId!, description: bag.description!, dueDate: bag.dueDate!, categoryId: bag.categoryId!, categoryName: bag.categoryName!, filter: bag.filter! });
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
    if (outcome === 'empty') {
            return;
    }
    if (outcome === 'success') {
            return;
    }
    const _exhaustive: never = outcome;
    throw new Error(`Unhandled outcome '${_exhaustive}'`);
}

export async function applyUpdateTodoEffects(outcome: UpdateTodoOutcome, _bag: UpdateTodoBag, effects: TodosEffects): Promise<void> {
    if (outcome === 'empty') {
        await effects.endEdit();
        return;
    }
    if (outcome === 'success') {
        await effects.endEdit();
        return;
    }
    const _exhaustive: never = outcome;
    throw new Error(`Unhandled outcome '${_exhaustive}'`);
}
