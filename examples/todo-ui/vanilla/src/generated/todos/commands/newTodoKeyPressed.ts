import { journalWriter, type Journal } from '../../journal/journal.js';
import type { Runtime, DevExecuteFlag } from '../../utils/runtime.js';
import type { Spawn } from '../../utils/spawn.js';
import type { Transaction } from '../../utils/transaction.js';
import { newTodoKeyPressedFunctions } from '../../../todos/newTodoKeyPressedFunctions.js';
import type { TodosModules } from '../todosApi.js';
import type { TodosLookups } from '../todosLookups.js';
import type { TodosEffects } from '../todosEffects.js';
import type { TodosGateways } from '../todosGateways.js';
import type { NewTodoKeyPressedBag, NewTodoKeyPressedOutcome } from '../todosTypes.js';
import { BAG_VERSION } from '../todosTypes.js';

const MODULE = 'todos';
const COMMAND = 'newTodoKeyPressed';

export type NewTodoKeyPressedDeps = Runtime & DevExecuteFlag & {
    lookups: TodosLookups
    effects: TodosEffects
    gateways: TodosGateways
    journal: Journal
    spawn: Spawn
    transaction: Transaction
    modules: TodosModules
};

export type NewTodoKeyPressedCallOptions = {
    id?: string
    timestamp?: string
    credential?: string
};

export async function newTodoKeyPressed(
    keyCode: number,
    deps: NewTodoKeyPressedDeps,
    options?: NewTodoKeyPressedCallOptions
): Promise<void> {
    const bag: NewTodoKeyPressedBag = {
        id: options?.id ?? deps.uuid(),
        timestamp: options?.timestamp ?? deps.now(),
        bagVersion: BAG_VERSION,
        credential: options?.credential,
        keyCode,
    };
    return executeNewTodoKeyPressed(bag, deps);
}

export async function executeNewTodoKeyPressed(
    bag: NewTodoKeyPressedBag,
    deps: NewTodoKeyPressedDeps
): Promise<void> {
    return deps.transaction.run('todos.newTodoKeyPressed', () => runNewTodoKeyPressed(bag, deps));
}

async function runNewTodoKeyPressed(
    bag: NewTodoKeyPressedBag,
    deps: NewTodoKeyPressedDeps
): Promise<void> {
    const journal = journalWriter(deps, { module: MODULE, command: COMMAND }, bag);
    let outcome: NewTodoKeyPressedOutcome;
    try {
        await journal('start');
        await journal('pinned');

        bag.description = await deps.lookups.draft();
        bag.dueDate = await deps.lookups.draftDueDate();
        bag.assignee = await deps.lookups.draftAssignee();
        bag.categoryId = await deps.lookups.categoryId();
        bag.categoryName = await deps.lookups.categoryName();
        bag.filter = await deps.lookups.filter();

        outcome = await newTodoKeyPressedFunctions.resolveOutcome(bag);
        await journal('resolved', { outcome });
        await applyNewTodoKeyPressedEffects(outcome, bag, deps.effects);
        await journal('done', { outcome });
        if (outcome === 'enter') {
            await deps.modules.todos.createTodo({}, { timestamp: bag.timestamp, credential: bag.credential });
        }
    } catch (error) {
        try {
            await journal('failed', { error });
        } catch {
        }
        throw error;
    }
    if (outcome === 'enter') {
            return;
    }
    if (outcome === 'esc') {
            return;
    }
    if (outcome === 'other') {
            return;
    }
    const _exhaustive: never = outcome;
    throw new Error(`Unhandled outcome '${_exhaustive}'`);
}

export async function applyNewTodoKeyPressedEffects(outcome: NewTodoKeyPressedOutcome, _bag: NewTodoKeyPressedBag, effects: TodosEffects): Promise<void> {
    if (outcome === 'enter') {
        return;
    }
    if (outcome === 'esc') {
        await effects.clearDraft();
        return;
    }
    if (outcome === 'other') {
        return;
    }
    const _exhaustive: never = outcome;
    throw new Error(`Unhandled outcome '${_exhaustive}'`);
}
