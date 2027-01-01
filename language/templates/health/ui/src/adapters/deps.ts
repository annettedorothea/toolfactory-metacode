import { createHealthApi, type HealthModules } from '../generated/health/healthApi.js';
import type { HealthDispatchDeps } from '../generated/health/dispatch.js';
import { createMemoryJournal } from './memory.js';
import { createHealthGateways } from './gateways.js';
import { createBrowserRuntime } from './runtime.js';

export function createAppDeps(): { modules: HealthModules; healthDeps: HealthDispatchDeps } {
    const runtime = createBrowserRuntime();
    const modules = {} as HealthModules;
    const healthDeps: HealthDispatchDeps = {
        lookups: {},
        gateways: createHealthGateways(),
        journal: createMemoryJournal(),
        uuid: runtime.uuid,
        now: runtime.now,
        devExecute: false,
        modules
    };
    modules.health = createHealthApi(healthDeps);
    return { modules, healthDeps };
}
