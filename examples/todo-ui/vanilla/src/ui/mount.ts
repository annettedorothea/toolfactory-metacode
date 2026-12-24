import type { CommonsModules } from '../generated/commons/commonsApi.js';
import { subscribe } from '../adapters/todoStore.js';
import { scheduleDatePickerPaint } from './datePaint.js';
import { restoreFocus, snapshotFocus } from './focus.js';
import { renderApp } from './render.js';

export function mount(root: HTMLElement, modules: CommonsModules): () => void {
    let paintId = 0;
    const paintNow = () => {
        const id = ++paintId;
        const snap = snapshotFocus(root);
        void (async () => {
            const [routeView, shellView, categoryView, todoView] = await Promise.all([
                modules.commons.routeView({}),
                modules.commons.shellView({}),
                modules.categories.categoryView({}),
                modules.todos.todoView({})
            ]);
            if (id !== paintId) {
                return;
            }
            root.innerHTML = renderApp({ routeView, shellView, categoryView, todoView });
            restoreFocus(root, snap);
        })().catch((error) => {
            console.error('paint failed', error);
        });
    };
    const paint = scheduleDatePickerPaint(root, paintNow);
    paint();
    return subscribe(paint);
}
