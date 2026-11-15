import { APP_VERSION, type Journal, type JournalStage } from '../../journal/journal.js';
import { bagForJournal } from '../../utils/bagForJournal.js';
import type { Runtime, SimulationFlag, DevExecuteFlag } from '../../utils/runtime.js';
import type { Spawn } from '../../utils/spawn.js';
import type { Transaction } from '../../utils/transaction.js';
import { submitUpdateTodoFunctions } from '../../../todos/submitUpdateTodoFunctions.js';
import type { TodosModules } from '../todosApi.js';
import type { TodosLookups } from '../todosLookups.js';
import type { TodosEffects } from '../todosEffects.js';
import type { TodosGateways } from '../todosGateways.js';
import type { SubmitUpdateTodoBag, SubmitUpdateTodoOutcome } from '../todosTypes.js';
import { BAG_VERSION } from '../todosTypes.js';

const MODULE = 'todos';
const COMMAND = 'submitUpdateTodo';

export type SubmitUpdateTodoDeps = Runtime & SimulationFlag & DevExecuteFlag & {
    lookups: TodosLookups
    effects: TodosEffects
    gateways: TodosGateways
    journal: Journal
    spawn: Spawn
    transaction: Transaction
    modules: TodosModules
};

export type SubmitUpdateTodoCallOptions = {
    id?: string
    timestamp?: string
    credential?: string
};

export async function submitUpdateTodo(
    todoId: string,
    description: string,
    dueDate: string,
    categoryId: string,
    categoryName: string,
    filter: string,
    deps: SubmitUpdateTodoDeps,
    options?: SubmitUpdateTodoCallOptions
): Promise<void> {
    const bag: SubmitUpdateTodoBag = {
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
    return executeSubmitUpdateTodo(bag, deps);
}

export async function executeSubmitUpdateTodo(
    bag: SubmitUpdateTodoBag,
    deps: SubmitUpdateTodoDeps
): Promise<void> {
    return deps.transaction.run('todos.submitUpdateTodo', () => runSubmitUpdateTodo(bag, deps));
}

async function runSubmitUpdateTodo(
    bag: SubmitUpdateTodoBag,
    deps: SubmitUpdateTodoDeps
): Promise<void> {
    let stage: JournalStage = 'beforePins';
    let outcome: SubmitUpdateTodoOutcome;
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
            if (bag.updated === undefined) {
                throw new Error('simulation: missing gateway stub updated');
            }
        } else {
            if (bag.updated !== undefined) {
                throw new Error('gateway stub present but simulation is off: updated');
            }
            bag.updated = await deps.gateways.apiUpdateTodo(bag.todoId!, bag.description!, bag.dueDate!);
        }

        stage = 'afterResolve';
        outcome = await submitUpdateTodoFunctions.resolveOutcome(bag, deps.lookups);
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
        await applySubmitUpdateTodoEffects(outcome, bag, deps.effects);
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

export async function applySubmitUpdateTodoEffects(outcome: SubmitUpdateTodoOutcome, _bag: SubmitUpdateTodoBag, _effects: TodosEffects): Promise<void> {
    if (outcome === 'success') {
        return;
    }
    const _exhaustive: never = outcome;
    throw new Error(`Unhandled outcome '${_exhaustive}'`);
}
