import { journalWriter, type Journal } from '../../journal/journal.js';
import { requireBagFields } from '../../utils/requireBagFields.js';
import type { Runtime, DevExecuteFlag } from '../../utils/runtime.js';
import type { Spawn } from '../../utils/spawn.js';
import type { Transaction } from '../../utils/transaction.js';
import { updateTodoFunctions } from '../../../todo/updateTodoFunctions.js';
import type { TodoModules } from '../todoApi.js';
import type { TodoLookups } from '../todoLookups.js';
import type { TodoEffects } from '../todoEffects.js';
import type { TodoGateways } from '../todoGateways.js';
import type { UpdateTodoBag, UpdateTodoOutcome } from '../todoTypes.js';
import { BAG_VERSION } from '../todoTypes.js';

const MODULE = 'todo';
const COMMAND = 'updateTodo';

export type UpdateTodoDeps = Runtime & DevExecuteFlag & {
    lookups: TodoLookups
    effects: TodoEffects
    gateways: TodoGateways
    journal: Journal
    spawn: Spawn
    transaction: Transaction
    modules: TodoModules
};

export type UpdateTodoCallOptions = {
    id?: string
    timestamp?: string
    credential?: string
};

export async function updateTodo(
    todoId: string,
    description: string,
    dueDate: string | undefined,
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
    };
    return executeUpdateTodo(bag, deps);
}

export async function executeUpdateTodo(
    bag: UpdateTodoBag,
    deps: UpdateTodoDeps
): Promise<void> {
    return deps.transaction.run('todo.updateTodo', () => runUpdateTodo(bag, deps));
}

async function runUpdateTodo(
    bag: UpdateTodoBag,
    deps: UpdateTodoDeps
): Promise<void> {
    const journal = journalWriter(deps, { module: MODULE, command: COMMAND }, bag);
    let outcome: UpdateTodoOutcome;
    try {
        await journal('start');
        await journal('pinned');

        bag.todoExists = await deps.lookups.hasTodo(bag.todoId!);
        bag.foundTodo = await deps.lookups.todoById(bag.todoId!);
        await updateTodoFunctions.ensureTodoPresent(bag);
        await updateTodoFunctions.ensureCanMutate(bag);
        await updateTodoFunctions.ensureDueDateValid(bag);
        bag.updatedDateTime = bag.timestamp;

        outcome = 'success';
        await journal('resolved', { outcome });
        await applyUpdateTodoEffects(outcome, bag, deps.effects);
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

export async function applyUpdateTodoEffects(outcome: UpdateTodoOutcome, bag: UpdateTodoBag, effects: TodoEffects): Promise<void> {
    if (outcome === 'success') {
        requireBagFields(bag, ['todoId', 'description', 'updatedDateTime'] as const);
        await effects.updateTodo({
            todoId: bag.todoId,
            description: bag.description,
            dueDate: bag.dueDate,
            updatedDateTime: bag.updatedDateTime,
        });
        return;
    }
    const _exhaustive: never = outcome;
    throw new Error(`Unhandled outcome '${_exhaustive}'`);
}
