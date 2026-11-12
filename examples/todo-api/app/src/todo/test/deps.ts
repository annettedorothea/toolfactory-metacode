import type { TodoSqlite } from '../../adapters/sqlite/todoDb.js';
import { createLoggingEffects } from '../../adapters/logging/effects.js';
import type { LoggingDispatchDeps } from '../../generated/logging/dispatch.js';
import { createLoggingApi, type LoggingModules } from '../../generated/logging/loggingApi.js';
import { createTodoApi, type TodoModules } from '../../generated/todo/todoApi.js';
import type { TodoDispatchDeps } from '../../generated/todo/dispatch.js';
import type { TodoEffects } from '../../generated/todo/todoEffects.js';
import type { TodoGateways } from '../../generated/todo/todoGateways.js';

export function baseDeps(
    sqlite: TodoSqlite,
    overrides?: {
        effects?: TodoEffects;
        gateways?: TodoGateways;
        simulation?: boolean;
        devExecute?: boolean;
    }
): TodoDispatchDeps {
    const modules = {} as TodoModules;
    const deps: TodoDispatchDeps = {
        lookups: sqlite.lookups,
        effects: overrides?.effects ?? sqlite.effects,
        gateways: overrides?.gateways ?? sqlite.gateways,
        journal: sqlite.journal,
        spawn: sqlite.spawn,
        transaction: sqlite.transaction,
        uuid: sqlite.uuid,
        now: sqlite.now,
        simulation: overrides?.simulation ?? false,
        devExecute: overrides?.devExecute ?? false,
        modules
    };
    modules.todo = createTodoApi(deps);
    const loggingDeps: LoggingDispatchDeps = {
        lookups: {},
        effects: createLoggingEffects(),
        gateways: {},
        journal: sqlite.journal,
        spawn: sqlite.spawn,
        transaction: sqlite.transaction,
        uuid: sqlite.uuid,
        now: sqlite.now,
        simulation: overrides?.simulation ?? false,
        devExecute: overrides?.devExecute ?? false,
        modules: modules as unknown as LoggingModules
    };
    modules.logging = createLoggingApi(loggingDeps);
    return deps;
}
