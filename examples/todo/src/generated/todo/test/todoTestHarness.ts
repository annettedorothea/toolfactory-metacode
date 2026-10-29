import {
    clearJournal,
    createSpyJournal,
    journalStages,
    type SpyJournal
} from '../../journal/testHelpers.js';
import { createCategory } from '../operations/createCategory.js';
import { createTodo } from '../operations/createTodo.js';
import { notifyCreated } from '../operations/notifyCreated.js';
import { listTodos } from '../reads/listTodos.js';
import type { TodoEffects, TodoViews } from '../todoPorts.js';
import type { TodoItem } from '../todoTypes.js';

export type TodoEffectCalls = {
    addTodo: Array<Parameters<TodoEffects['addTodo']>[0]>
    addCategory: Array<Parameters<TodoEffects['addCategory']>[0]>
    markTodoCreated: number
};

export type TodoTestHarness = {
    views: TodoViews
    effects: TodoEffects & { calls: TodoEffectCalls }
    journal: SpyJournal
    store: { categories: Set<string>; items: Record<string, unknown>[] }
    createCategory: (categoryId: string) => ReturnType<typeof createCategory>
    createTodo: (description: string, categoryId: string) => ReturnType<typeof createTodo>
    notifyCreated: () => ReturnType<typeof notifyCreated>
    listTodos: (categoryId: string) => ReturnType<typeof listTodos>
    journalStages: (operation: string) => ReturnType<typeof journalStages>
    clearJournal: () => void
};

export type TodoTestHarnessOptions = {
    categories?: string[]
};

export function createTodoTestHarness(options: TodoTestHarnessOptions = {}): TodoTestHarness {
    const store = {
        categories: new Set(options.categories ?? []),
        items: [] as Record<string, unknown>[]
    };

    const calls: TodoEffectCalls = {
        addTodo: [],
        addCategory: [],
        markTodoCreated: 0,
    };

    const views: TodoViews = {
        async byCategory(categoryId) {
            return store.items.filter(item => item.categoryId === categoryId) as TodoItem[];
        },
        async hasCategory(categoryId) {
            return store.categories.has(categoryId);
        },
    };

    const effects: TodoEffects & { calls: TodoEffectCalls } = {
        calls,
        async addTodo(args) {
            calls.addTodo.push(args);
            const todo = { ...args } as unknown as TodoItem;
            store.items.push(todo as unknown as Record<string, unknown>);
            return { todo };
        },
        async addCategory(args) {
            calls.addCategory.push(args);
            store.categories.add(args.categoryId);
        },
        async markTodoCreated() {
            calls.markTodoCreated += 1;
        },
    };

    const journal = createSpyJournal();
    const deps = { views, effects, journal };

    return {
        store,
        views,
        effects,
        journal,
        createCategory: (categoryId) => createCategory(categoryId, deps),
        createTodo: (description, categoryId) => createTodo(description, categoryId, deps),
        notifyCreated: () => notifyCreated(deps),
        listTodos: (categoryId) => listTodos(categoryId, { views }),
        journalStages: operation => journalStages(journal, operation),
        clearJournal: () => clearJournal(journal)
    };
}
