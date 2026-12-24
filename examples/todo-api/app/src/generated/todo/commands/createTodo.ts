import { journalWriter, type Journal } from '../../journal/journal.js';
import { requireBagFields } from '../../utils/requireBagFields.js';
import type { Runtime, DevExecuteFlag } from '../../utils/runtime.js';
import type { Spawn } from '../../utils/spawn.js';
import type { Transaction } from '../../utils/transaction.js';
import { createTodoFunctions } from '../../../todo/createTodoFunctions.js';
import type { TodoModules } from '../todoApi.js';
import type { TodoLookups } from '../todoLookups.js';
import type { TodoEffects } from '../todoEffects.js';
import type { TodoGateways } from '../todoGateways.js';
import type { CreateTodoBag, CreateTodoOutcome, Todo } from '../todoTypes.js';
import { BAG_VERSION } from '../todoTypes.js';

const MODULE = 'todo';
const COMMAND = 'createTodo';

export type CreateTodoDeps = Runtime & DevExecuteFlag & {
    lookups: TodoLookups
    effects: TodoEffects
    gateways: TodoGateways
    journal: Journal
    spawn: Spawn
    transaction: Transaction
    modules: TodoModules
};

export type CreateTodoCallOptions = {
    id?: string
    timestamp?: string
    credential?: string
};

export async function createTodo(
    description: string,
    categoryId: string,
    dueDate: string | undefined,
    assignee: string | undefined,
    deps: CreateTodoDeps,
    options?: CreateTodoCallOptions
): Promise<{ todo: Todo }> {
    const bag: CreateTodoBag = {
        id: options?.id ?? deps.uuid(),
        timestamp: options?.timestamp ?? deps.now(),
        bagVersion: BAG_VERSION,
        credential: options?.credential,
        description,
        categoryId,
        dueDate,
        assignee,
    };
    return executeCreateTodo(bag, deps);
}

export async function executeCreateTodo(
    bag: CreateTodoBag,
    deps: CreateTodoDeps
): Promise<{ todo: Todo }> {
    return deps.transaction.run('todo.createTodo', () => runCreateTodo(bag, deps));
}

async function runCreateTodo(
    bag: CreateTodoBag,
    deps: CreateTodoDeps
): Promise<{ todo: Todo }> {
    const journal = journalWriter(deps, { module: MODULE, command: COMMAND }, bag);
    let outcome: CreateTodoOutcome;
    try {
        await journal('start');
        await journal('pinned');

        bag.categoryExists = await deps.lookups.hasCategory(bag.categoryId!);
        if (bag.userNames !== undefined) {
            if (!deps.devExecute) {
                throw new Error('gateway stub only allowed on /dev/execute: userNames');
            }
        } else {
            bag.userNames = await deps.gateways.listUserNames();
        }
        await createTodoFunctions.ensureCanCreate(bag);
        await createTodoFunctions.ensureCategoryPresent(bag);
        await createTodoFunctions.ensureDueDateValid(bag);
        bag.done = false;
        bag.createdDateTime = bag.timestamp;

        outcome = 'success';
        await journal('resolved', { outcome });
        await applyCreateTodoEffects(outcome, bag, deps.effects);
        await journal('done', { outcome });
        if (outcome === 'success') {
            deps.spawn(() => deps.modules.todo.notifyTodoCreated({ description: bag.description! }, { timestamp: bag.timestamp, credential: bag.credential }));
            deps.spawn(() => deps.modules.logging.log({ description: bag.description! }, { timestamp: bag.timestamp, credential: bag.credential }));
        }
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

export async function applyCreateTodoEffects(outcome: CreateTodoOutcome, bag: CreateTodoBag, effects: TodoEffects): Promise<void> {
    if (outcome === 'success') {
        requireBagFields(bag, ['id', 'description', 'done', 'categoryId', 'createdDateTime'] as const);
        bag.todo = await effects.addTodo({
            id: bag.id,
            description: bag.description,
            done: bag.done,
            categoryId: bag.categoryId,
            createdDateTime: bag.createdDateTime,
            dueDate: bag.dueDate,
            assignee: bag.assignee,
        });
        return;
    }
    const _exhaustive: never = outcome;
    throw new Error(`Unhandled outcome '${_exhaustive}'`);
}
