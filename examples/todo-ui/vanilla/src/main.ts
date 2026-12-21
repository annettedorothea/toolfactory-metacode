import { createAppDeps, routeFromPath } from './adapters/deps.js';
import { bindRoot } from './ui/bind.js';
import { mount } from './ui/mount.js';
import './styles.css';

const root = document.querySelector<HTMLElement>('#app');
if (!root) {
    throw new Error('#app missing');
}

const deps = createAppDeps();
const { commons } = deps.modules;

mount(root, deps.modules);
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
