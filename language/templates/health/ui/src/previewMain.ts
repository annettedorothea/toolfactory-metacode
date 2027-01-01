import { createAppDeps } from './adapters/deps.js';
import { bindUi } from './ui/generated/bindUi.js';
import { attachUiQueries } from './ui/generated/queries.js';
import { previewMarkup, renderPreviewCatalog } from './ui/generated/preview.js';

const found = document.querySelector<HTMLElement>('#preview');
if (!found) {
    throw new Error('#preview missing');
}
const previewRoot: HTMLElement = found;

const deps = createAppDeps();
if (import.meta.env.DEV) {
    attachUiQueries(deps.modules);
}
previewRoot.innerHTML = previewMarkup();
const foundView = previewRoot.querySelector<HTMLElement>('#ui-preview-view');
if (!foundView) {
    throw new Error('#ui-preview-view missing');
}
const viewRoot: HTMLElement = foundView;
bindUi(viewRoot, deps.modules);

async function paint() {
    const healthView = await deps.modules.health.healthView({});
    viewRoot.innerHTML = renderPreviewCatalog('health', { 'health.healthView': healthView });
}

void paint().catch((error) => {
    console.error('preview paint failed', error);
});
