import type { CommonsModules } from '../generated/commons/commonsApi.js';
import { subscribe } from '../adapters/todoStore.js';
import { renderApp } from './render.js';

type FocusSnapshot = {
    action: string;
    todoId?: string;
    categoryId?: string;
    selectionStart: number | null;
    selectionEnd: number | null;
};

function snapshotFocus(root: HTMLElement): FocusSnapshot | null {
    const active = document.activeElement;
    if (!(active instanceof HTMLInputElement) || !root.contains(active)) {
        return null;
    }
    const action = active.dataset.action;
    if (!action) {
        return null;
    }
    return {
        action,
        todoId: active.dataset.todoId,
        categoryId: active.dataset.categoryId,
        selectionStart: active.selectionStart,
        selectionEnd: active.selectionEnd
    };
}

function restoreFocus(root: HTMLElement, snap: FocusSnapshot | null): void {
    if (!snap) {
        return;
    }
    const candidates = Array.from(
        root.querySelectorAll<HTMLInputElement>(`[data-action="${snap.action}"]`)
    );
    const match =
        candidates.find((el) => {
            if (snap.todoId && el.dataset.todoId !== snap.todoId) return false;
            if (snap.categoryId && el.dataset.categoryId !== snap.categoryId) return false;
            return true;
        }) ?? candidates[0];
    if (!match) {
        return;
    }
    match.focus();
    if (snap.selectionStart != null && snap.selectionEnd != null) {
        try {
            match.setSelectionRange(snap.selectionStart, snap.selectionEnd);
        } catch {
            /* date inputs reject selection range */
        }
    }
}

export function mount(root: HTMLElement, modules: CommonsModules): () => void {
    let paintId = 0;
    const paint = () => {
        const id = ++paintId;
        const snap = snapshotFocus(root);
        void (async () => {
            const [route, categories, todos] = await Promise.all([
                modules.commons.routeView({}),
                modules.categories.categoryView({}),
                modules.todos.todoView({})
            ]);
            if (id !== paintId) {
                return;
            }
            root.innerHTML = renderApp({ route, categories, todos });
            restoreFocus(root, snap);
        })().catch((error) => {
            console.error('paint failed', error);
        });
    };
    paint();
    return subscribe(paint);
}
