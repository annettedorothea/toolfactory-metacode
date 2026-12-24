import { journalWriter, type Journal } from '../../journal/journal.js';
import type { Runtime, DevExecuteFlag } from '../../utils/runtime.js';
import { todoViewFunctions } from '../../../todos/todoViewFunctions.js';
import type { TodosGateways } from '../todosGateways.js';
import type { TodosLookups } from '../todosLookups.js';
import type { TodoViewBag, TodoItem } from '../todosTypes.js';
import { BAG_VERSION } from '../todosTypes.js';

const MODULE = 'todos';
const QUERY = 'todoView';

export type TodoViewDeps = Runtime & DevExecuteFlag & {
    lookups: TodosLookups
    gateways: TodosGateways
    journal: Journal
};

export type TodoViewCallOptions = {
    id?: string
    timestamp?: string
    credential?: string
};

export async function todoView(
    deps: TodoViewDeps,
    options?: TodoViewCallOptions
): Promise<{ categoryId: string; categoryName: string; filter: string; draft: string; draftDueDate: string; draftAssignee: string; editingId: string; editedDescription: string; editedDueDate: string; todos: TodoItem[]; visibleTodos: TodoItem[]; userNames: string[]; itemsLeftLabel: string; allDone: boolean; loading: boolean; loggedIn: boolean; canCreateOwn: boolean; canAssignOthers: boolean }> {
    const bag: TodoViewBag = {
        id: options?.id ?? deps.uuid(),
        timestamp: options?.timestamp ?? deps.now(),
        bagVersion: BAG_VERSION,
        credential: options?.credential,
    };
    return executeTodoView(bag, deps);
}

export async function executeTodoView(
    bag: TodoViewBag,
    deps: TodoViewDeps
): Promise<{ categoryId: string; categoryName: string; filter: string; draft: string; draftDueDate: string; draftAssignee: string; editingId: string; editedDescription: string; editedDueDate: string; todos: TodoItem[]; visibleTodos: TodoItem[]; userNames: string[]; itemsLeftLabel: string; allDone: boolean; loading: boolean; loggedIn: boolean; canCreateOwn: boolean; canAssignOthers: boolean }> {
    const journal = journalWriter(deps, { module: MODULE, query: QUERY }, bag);
    try {
        await journal('start');

        bag.categoryId = await deps.lookups.categoryId();
        bag.categoryName = await deps.lookups.categoryName();
        bag.filter = await deps.lookups.filter();
        bag.draft = await deps.lookups.draft();
        bag.draftDueDate = await deps.lookups.draftDueDate();
        bag.draftAssignee = await deps.lookups.draftAssignee();
        bag.editingId = await deps.lookups.editingId();
        bag.editedDescription = await deps.lookups.editedDescription();
        bag.editedDueDate = await deps.lookups.editedDueDate();
        bag.todos = await deps.lookups.todos();
        bag.userNames = await deps.lookups.userNames();
        bag.loading = await deps.lookups.loading();
        bag.loggedIn = await deps.lookups.loggedIn();
        bag.customerId = await deps.lookups.customerId();
        bag.role = await deps.lookups.role();
        await todoViewFunctions.computeVisibleTodos(bag);
        await todoViewFunctions.computeItemsLeftLabel(bag);
        await todoViewFunctions.computeAllDone(bag);
        await todoViewFunctions.computeCanCreateOwn(bag);
        await todoViewFunctions.computeCanAssignOthers(bag);

        await journal('done');
        return { categoryId: bag.categoryId!, categoryName: bag.categoryName!, filter: bag.filter!, draft: bag.draft!, draftDueDate: bag.draftDueDate!, draftAssignee: bag.draftAssignee!, editingId: bag.editingId!, editedDescription: bag.editedDescription!, editedDueDate: bag.editedDueDate!, todos: bag.todos!, visibleTodos: bag.visibleTodos!, userNames: bag.userNames!, itemsLeftLabel: bag.itemsLeftLabel!, allDone: bag.allDone!, loading: bag.loading!, loggedIn: bag.loggedIn!, canCreateOwn: bag.canCreateOwn!, canAssignOthers: bag.canAssignOthers! };
    } catch (error) {
        try {
            await journal('failed', { error });
        } catch {
        }
        throw error;
    }
}
