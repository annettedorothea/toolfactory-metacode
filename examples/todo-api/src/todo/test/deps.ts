import type { TodoSqlite } from '../../adapters/sqlite/todoDb.js';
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
) {
    return {
        lookups: sqlite.lookups,
        effects: overrides?.effects ?? sqlite.effects,
        gateways: overrides?.gateways ?? sqlite.gateways,
        journal: sqlite.journal,
        spawn: sqlite.spawn,
        uuid: sqlite.uuid,
        now: sqlite.now,
        simulation: overrides?.simulation ?? false,
        devExecute: overrides?.devExecute ?? false
    };
}

export function runCmd<T>(sqlite: TodoSqlite, fn: () => Promise<T>): Promise<T> {
    return sqlite.unitOfWork.run(fn);
}
