type FocusSnapshot = {
    ui: string;
    todoId?: string;
    categoryId?: string;
    selectionStart: number | null;
    selectionEnd: number | null;
};

export function snapshotFocus(root: HTMLElement): FocusSnapshot | null {
    const active = document.activeElement;
    if (!(active instanceof HTMLInputElement) || !root.contains(active)) {
        return null;
    }
    const ui = active.dataset.ui ?? active.closest<HTMLElement>('[data-ui]')?.dataset.ui;
    if (!ui) {
        return null;
    }
    const host = (active.closest('[data-ui]') as HTMLElement | null) ?? active;
    const row = host.closest<HTMLElement>('[data-list-item]');
    return {
        ui,
        todoId: host.dataset.paramTodoId ?? row?.dataset.itemId ?? undefined,
        categoryId: host.dataset.paramCategoryId ?? row?.dataset.itemCategoryId ?? undefined,
        selectionStart: active.selectionStart,
        selectionEnd: active.selectionEnd
    };
}

export function restoreFocus(root: HTMLElement, snap: FocusSnapshot | null): void {
    if (!snap) {
        return;
    }
    const candidates = Array.from(
        root.querySelectorAll<HTMLInputElement>(`[data-ui="${snap.ui}"]`)
    ).filter((el) => el instanceof HTMLInputElement);
    const match =
        candidates.find((el) => {
            const host = (el.closest('[data-ui]') as HTMLElement | null) ?? el;
            const row = host.closest<HTMLElement>('[data-list-item]');
            const todoId = host.dataset.paramTodoId ?? row?.dataset.itemId;
            const categoryId = host.dataset.paramCategoryId ?? row?.dataset.itemCategoryId;
            if (snap.todoId && todoId !== snap.todoId) return false;
            if (snap.categoryId && categoryId !== snap.categoryId) return false;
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
