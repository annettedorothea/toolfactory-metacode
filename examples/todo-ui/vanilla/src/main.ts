import { createAppDeps, routeFromPath } from './adapters/deps.js';
import { hydrateSessionFromStorage } from './adapters/todoStore.js';
import { takeOauthReturnUrl } from './auth/oauth.js';
import { bindUi } from './ui/generated/bindUi.js';
import { attachUiQueries } from './ui/generated/queries.js';
import { mount } from './ui/mount.js';
import './styles.css';

const root = document.querySelector<HTMLElement>('#app');
if (!root) {
    throw new Error('#app missing');
}

hydrateSessionFromStorage();
const deps = createAppDeps();
if (import.meta.env.DEV) {
    attachUiQueries(deps.modules);
}
const { commons } = deps.modules;

mount(root, deps.modules);
bindUi(root, deps.modules);

async function bootstrap() {
    try {
        if (window.location.pathname === '/callback') {
            await commons.completeLogin({ search: window.location.search });
            const returnUrl = takeOauthReturnUrl();
            if (returnUrl !== '/') {
                window.location.replace(returnUrl);
                return;
            }
            window.history.replaceState({}, '', '/');
        }
        const route = routeFromPath();
        await commons.init({ categoryName: route.categoryName, filter: route.filter });
    } catch (err) {
        console.error('bootstrap failed', err);
    }
}

function onPopState() {
    void bootstrap();
}

window.addEventListener('popstate', onPopState);
void bootstrap();
