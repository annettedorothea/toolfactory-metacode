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

export function mount(root: HTMLElement): () => void {
    const paint = () => {
        const snap = snapshotFocus(root);
        root.innerHTML = renderApp();
        restoreFocus(root, snap);
    };
    paint();
    return subscribe(paint);
}
