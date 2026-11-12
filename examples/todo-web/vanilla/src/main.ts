import { createAppDeps, routeFromPath } from './adapters/deps.js';
import { startDevExecuteClient } from './adapters/devExecuteClient.js';
import { bindRoot } from './ui/bind.js';
import { mount } from './ui/mount.js';
import './styles.css';

startDevExecuteClient();

const root = document.querySelector<HTMLElement>('#app');
if (!root) {
    throw new Error('#app missing');
}

const deps = createAppDeps();
const { commons } = deps.modules;

mount(root);
bindRoot(root, deps.modules);

async function bootstrap() {
    const route = routeFromPath();
    await commons.init({ categoryName: route.categoryName, filter: route.filter });
}

function onPopState() {
    void bootstrap();
}

window.addEventListener('popstate', onPopState);
void bootstrap();
