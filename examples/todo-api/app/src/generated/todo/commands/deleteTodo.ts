import { journalWriter, type Journal } from '../../journal/journal.js';
import { requireBagFields } from '../../utils/requireBagFields.js';
import type { Runtime, DevExecuteFlag } from '../../utils/runtime.js';
import type { Spawn } from '../../utils/spawn.js';
import type { Transaction } from '../../utils/transaction.js';
import { deleteTodoFunctions } from '../../../todo/deleteTodoFunctions.js';
import type { TodoModules } from '../todoApi.js';
import type { TodoLookups } from '../todoLookups.js';
import type { TodoEffects } from '../todoEffects.js';
import type { TodoGateways } from '../todoGateways.js';
import type { DeleteTodoBag, DeleteTodoOutcome } from '../todoTypes.js';
import { BAG_VERSION } from '../todoTypes.js';

const MODULE = 'todo';
const COMMAND = 'deleteTodo';

export type DeleteTodoDeps = Runtime & DevExecuteFlag & {
    lookups: TodoLookups
    effects: TodoEffects
    gateways: TodoGateways
    journal: Journal
    spawn: Spawn
    transaction: Transaction
    modules: TodoModules
};

export type DeleteTodoCallOptions = {
    id?: string
    timestamp?: string
    credential?: string
};

export async function deleteTodo(
    todoId: string,
    deps: DeleteTodoDeps,
    options?: DeleteTodoCallOptions
): Promise<void> {
    const bag: DeleteTodoBag = {
        id: options?.id ?? deps.uuid(),
        timestamp: options?.timestamp ?? deps.now(),
        bagVersion: BAG_VERSION,
        credential: options?.credential,
        todoId,
    };
    return executeDeleteTodo(bag, deps);
}

export async function executeDeleteTodo(
    bag: DeleteTodoBag,
    deps: DeleteTodoDeps
): Promise<void> {
    return deps.transaction.run('todo.deleteTodo', () => runDeleteTodo(bag, deps));
}

async function runDeleteTodo(
    bag: DeleteTodoBag,
    deps: DeleteTodoDeps
): Promise<void> {
    const journal = journalWriter(deps, { module: MODULE, command: COMMAND }, bag);
    let outcome: DeleteTodoOutcome;
    try {
        await journal('start');
        await journal('pinned');

        bag.foundTodo = await deps.lookups.todoById(bag.todoId!);
        await deleteTodoFunctions.ensureCanDelete(bag);

        outcome = 'success';
        await journal('resolved', { outcome });
        await applyDeleteTodoEffects(outcome, bag, deps.effects);
        await journal('done', { outcome });
    } catch (error) {
        try {
            await journal('failed', { error });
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

export async function applyDeleteTodoEffects(outcome: DeleteTodoOutcome, bag: DeleteTodoBag, effects: TodoEffects): Promise<void> {
    if (outcome === 'success') {
        requireBagFields(bag, ['todoId'] as const);
        await effects.deleteTodo({
            todoId: bag.todoId,
        });
        return;
    }
    const _exhaustive: never = outcome;
    throw new Error(`Unhandled outcome '${_exhaustive}'`);
}
