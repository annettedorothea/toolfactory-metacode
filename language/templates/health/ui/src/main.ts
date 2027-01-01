import { createAppDeps } from './adapters/deps.js';
import { bindUi } from './ui/generated/bindUi.js';
import { attachUiQueries } from './ui/generated/queries.js';
import { renderUiCatalog } from './ui/generated/view.js';

const found = document.querySelector<HTMLElement>('#app');
if (!found) {
    throw new Error('#app missing');
}
const root: HTMLElement = found;

const deps = createAppDeps();
if (import.meta.env.DEV) {
    attachUiQueries(deps.modules);
}
bindUi(root, deps.modules);

async function paint() {
    const healthView = await deps.modules.health.healthView({});
    root.innerHTML = `<h1>Health</h1>${renderUiCatalog('health', { healthView })}`;
}

void paint().catch((error) => {
    console.error('paint failed', error);
    root.textContent = 'Health unavailable';
});
