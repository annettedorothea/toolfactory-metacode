import { APP_VERSION, type Journal, type JournalStage } from '../../journal/journal.js';
import { bagForJournal } from '../../utils/bagForJournal.js';
import type { Runtime, SimulationFlag, DevExecuteFlag } from '../../utils/runtime.js';
import type { Spawn } from '../../utils/spawn.js';
import type { Transaction } from '../../utils/transaction.js';
import { deleteTodoFunctions } from '../../../todos/deleteTodoFunctions.js';
import type { TodosModules } from '../todosApi.js';
import type { TodosLookups } from '../todosLookups.js';
import type { TodosEffects } from '../todosEffects.js';
import type { TodosGateways } from '../todosGateways.js';
import type { DeleteTodoBag, DeleteTodoOutcome } from '../todosTypes.js';
import { BAG_VERSION } from '../todosTypes.js';

const MODULE = 'todos';
const COMMAND = 'deleteTodo';

export type DeleteTodoDeps = Runtime & SimulationFlag & DevExecuteFlag & {
    lookups: TodosLookups
    effects: TodosEffects
    gateways: TodosGateways
    journal: Journal
    spawn: Spawn
    transaction: Transaction
    modules: TodosModules
};

export type DeleteTodoCallOptions = {
    id?: string
    timestamp?: string
    credential?: string
};

export async function deleteTodo(
    todoId: string,
    categoryId: string,
    categoryName: string,
    filter: string,
    deps: DeleteTodoDeps,
    options?: DeleteTodoCallOptions
): Promise<void> {
    const bag: DeleteTodoBag = {
        id: options?.id ?? deps.uuid(),
        timestamp: options?.timestamp ?? deps.now(),
        bagVersion: BAG_VERSION,
        credential: options?.credential,
        todoId,
        categoryId,
        categoryName,
        filter,
    };
    return executeDeleteTodo(bag, deps);
}

export async function executeDeleteTodo(
    bag: DeleteTodoBag,
    deps: DeleteTodoDeps
): Promise<void> {
    return deps.transaction.run('todos.deleteTodo', () => runDeleteTodo(bag, deps));
}

async function runDeleteTodo(
    bag: DeleteTodoBag,
    deps: DeleteTodoDeps
): Promise<void> {
    let stage: JournalStage = 'beforePins';
    let outcome: DeleteTodoOutcome;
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
            if (bag.deleted === undefined) {
                throw new Error('simulation: missing gateway stub deleted');
            }
        } else {
            if (bag.deleted !== undefined) {
                throw new Error('gateway stub present but simulation is off: deleted');
            }
            bag.deleted = await deps.gateways.apiDeleteTodo(bag.todoId!);
        }

        stage = 'afterResolve';
        outcome = await deleteTodoFunctions.resolveOutcome(bag, deps.lookups);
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
        await applyDeleteTodoEffects(outcome, bag, deps.effects);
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

export async function applyDeleteTodoEffects(outcome: DeleteTodoOutcome, _bag: DeleteTodoBag, _effects: TodosEffects): Promise<void> {
    if (outcome === 'success') {
        return;
    }
    const _exhaustive: never = outcome;
    throw new Error(`Unhandled outcome '${_exhaustive}'`);
}
