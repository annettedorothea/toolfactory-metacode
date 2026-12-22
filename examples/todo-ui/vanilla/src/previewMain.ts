import { createAppDeps } from './adapters/deps.js';
import { subscribe } from './adapters/todoStore.js';
import { bindUi } from './ui/generated/bindUi.js';
import { previewMarkup, readPreviewQueries, renderPreviewView } from './ui/generated/preview.js';
import { restoreFocus, snapshotFocus } from './ui/focus.js';

const found = document.querySelector<HTMLElement>('#preview');
if (!found) {
    throw new Error('#preview missing');
}
const previewRoot: HTMLElement = found;

const deps = createAppDeps({ history: false });

previewRoot.innerHTML = previewMarkup();

const viewRoot = previewRoot.querySelector<HTMLElement>('#ui-preview-view');
if (!viewRoot) {
    throw new Error('#ui-preview-view missing');
}
const appRoot: HTMLElement = viewRoot;

bindUi(appRoot, deps.modules);

let paintId = 0;

async function paint(): Promise<void> {
    const id = ++paintId;
    const snap = snapshotFocus(appRoot);
    const views = await readPreviewQueries(deps.modules);
    if (id !== paintId) {
        return;
    }
    const pane = previewRoot.querySelector('#ui-preview-queries');
    if (pane) {
        pane.textContent = JSON.stringify(views, null, 2);
    }
    appRoot.innerHTML = renderPreviewView(views);
    restoreFocus(appRoot, snap);
}

subscribe(() => {
    void paint();
});

async function bootstrap(): Promise<void> {
    await deps.modules.commons.init({ categoryName: 'defaultCategory', filter: 'all' });
    await paint();
}

void bootstrap();
