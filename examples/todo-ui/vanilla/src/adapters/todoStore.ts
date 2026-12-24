import type { Category } from '../generated/categories/categoriesTypes.js';
import type { AuthSession, CatchError } from '../generated/commons/commonsTypes.js';
import type { TodoItem } from '../generated/todos/todosTypes.js';
import type { JournalRecord } from '../generated/journal/journal.js';
import { decodeClaims } from '../auth/oauth.js';
import { STORAGE_TOKEN_KEY } from '../config.js';

export type Filter = 'all' | 'open' | 'done';

export type TodoState = {
    categoryId: string;
    categoryName: string;
    filter: Filter;
    draft: string;
    draftDueDate: string;
    draftAssignee: string;
    categoryDraft: string;
    todos: TodoItem[];
    categories: Category[];
    userNames: string[];
    editingId: string;
    editedDescription: string;
    editedDueDate: string;
    editingCategoryId: string;
    editedCategoryName: string;
    error: CatchError | undefined;
    loading: Record<string, number>;
    journal: JournalRecord[];
    session: AuthSession | undefined;
};

type Listener = () => void;

const state: TodoState = {
    categoryId: '',
    categoryName: '',
    filter: 'all',
    draft: '',
    draftDueDate: '',
    draftAssignee: '',
    categoryDraft: '',
    todos: [],
    categories: [],
    userNames: [],
    editingId: '',
    editedDescription: '',
    editedDueDate: '',
    editingCategoryId: '',
    editedCategoryName: '',
    error: undefined,
    loading: {},
    journal: [],
    session: undefined
};

const listeners = new Set<Listener>();

export function getState(): TodoState {
    return state;
}

export function subscribe(listener: Listener): () => void {
    listeners.add(listener);
    return () => {
        listeners.delete(listener);
    };
}

export function notify(): void {
    for (const listener of listeners) {
        listener();
    }
}

export function bumpLoading(id: string, delta: 1 | -1): void {
    const next = Math.max(0, (state.loading[id] ?? 0) + delta);
    state.loading = { ...state.loading, [id]: next };
    notify();
}

export function appLoading(): boolean {
    return (state.loading.app ?? 0) > 0;
}

export function appendJournal(record: JournalRecord): void {
    state.journal.push(structuredClone(record));
}

export function hydrateSessionFromStorage(): void {
    const token = localStorage.getItem(STORAGE_TOKEN_KEY)?.trim();
    if (!token) {
        return;
    }
    const claims = decodeClaims(token);
    if (!claims.customerId) {
        return;
    }
    state.session = {
        customerId: String(claims.customerId),
        role: String(claims.role ?? 'user'),
        token
    };
}
