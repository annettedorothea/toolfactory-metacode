import { journalWriter, type Journal } from '../../journal/journal.js';
import { requireBagFields } from '../../utils/requireBagFields.js';
import type { Runtime, DevExecuteFlag } from '../../utils/runtime.js';
import type { Spawn } from '../../utils/spawn.js';
import type { Transaction } from '../../utils/transaction.js';
import { toggleTodoFunctions } from '../../../todo/toggleTodoFunctions.js';
import type { TodoModules } from '../todoApi.js';
import type { TodoLookups } from '../todoLookups.js';
import type { TodoEffects } from '../todoEffects.js';
import type { TodoGateways } from '../todoGateways.js';
import type { ToggleTodoBag, ToggleTodoOutcome, Todo } from '../todoTypes.js';
import { BAG_VERSION } from '../todoTypes.js';

const MODULE = 'todo';
const COMMAND = 'toggleTodo';

export type ToggleTodoDeps = Runtime & DevExecuteFlag & {
    lookups: TodoLookups
    effects: TodoEffects
    gateways: TodoGateways
    journal: Journal
    spawn: Spawn
    transaction: Transaction
    modules: TodoModules
};

export type ToggleTodoCallOptions = {
    id?: string
    timestamp?: string
    credential?: string
};

export async function toggleTodo(
    todoId: string,
    deps: ToggleTodoDeps,
    options?: ToggleTodoCallOptions
): Promise<{ todo: Todo }> {
    const bag: ToggleTodoBag = {
        id: options?.id ?? deps.uuid(),
        timestamp: options?.timestamp ?? deps.now(),
        bagVersion: BAG_VERSION,
        credential: options?.credential,
        todoId,
    };
    return executeToggleTodo(bag, deps);
}

export async function executeToggleTodo(
    bag: ToggleTodoBag,
    deps: ToggleTodoDeps
): Promise<{ todo: Todo }> {
    return deps.transaction.run('todo.toggleTodo', () => runToggleTodo(bag, deps));
}

async function runToggleTodo(
    bag: ToggleTodoBag,
    deps: ToggleTodoDeps
): Promise<{ todo: Todo }> {
    const journal = journalWriter(deps, { module: MODULE, command: COMMAND }, bag);
    let outcome: ToggleTodoOutcome;
    try {
        await journal('start');
        await journal('pinned');

        bag.todoExists = await deps.lookups.hasTodo(bag.todoId!);
        bag.foundTodo = await deps.lookups.todoById(bag.todoId!);
        await toggleTodoFunctions.ensureTodoPresent(bag);
        await toggleTodoFunctions.ensureCanMutate(bag);
        bag.currentlyDone = await deps.lookups.isDone(bag.todoId!);
        await toggleTodoFunctions.computeDone(bag);
        bag.updatedDateTime = bag.timestamp;

        outcome = 'success';
        await journal('resolved', { outcome });
        await applyToggleTodoEffects(outcome, bag, deps.effects);
        await journal('done', { outcome });
    } catch (error) {
        try {
            await journal('failed', { error });
        } catch {
        }
        throw error;
    }
    if (outcome === 'success') {
            return { todo: bag.todo! };
    }
    const _exhaustive: never = outcome;
    throw new Error(`Unhandled outcome '${_exhaustive}'`);
}

export async function applyToggleTodoEffects(outcome: ToggleTodoOutcome, bag: ToggleTodoBag, effects: TodoEffects): Promise<void> {
    if (outcome === 'success') {
        requireBagFields(bag, ['todoId', 'done', 'updatedDateTime'] as const);
        bag.todo = await effects.toggleTodo({
            todoId: bag.todoId,
            done: bag.done,
            updatedDateTime: bag.updatedDateTime,
        });
        return;
    }
    const _exhaustive: never = outcome;
    throw new Error(`Unhandled outcome '${_exhaustive}'`);
}
