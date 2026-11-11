import type { TodoSqlite } from '../../adapters/sqlite/todoDb.js';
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
    return deps;
}
