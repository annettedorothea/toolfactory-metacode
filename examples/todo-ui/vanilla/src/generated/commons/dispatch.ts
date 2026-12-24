import type { Journal } from '../journal/journal.js';
import type { Runtime, DevExecuteFlag } from '../utils/runtime.js';
import type { Spawn } from '../utils/spawn.js';
import type { Transaction } from '../utils/transaction.js';
import type { CommonsModules } from './commonsApi.js';
import type { CommonsLookups } from './commonsLookups.js';
import type { CommonsGateways } from './commonsGateways.js';
import type { CommonsEffects } from './commonsEffects.js';
import { executeInit } from './commands/init.js';
import type { InitBag } from './commonsTypes.js';
import { executeLoadApp } from './commands/loadApp.js';
import type { LoadAppBag } from './commonsTypes.js';
import { executeChangeFilter } from './commands/changeFilter.js';
import type { ChangeFilterBag } from './commonsTypes.js';
import { executeSelectCategory } from './commands/selectCategory.js';
import type { SelectCategoryBag } from './commonsTypes.js';
import { executeStartLogin } from './commands/startLogin.js';
import type { StartLoginBag } from './commonsTypes.js';
import { executeCompleteLogin } from './commands/completeLogin.js';
import type { CompleteLoginBag } from './commonsTypes.js';
import { executeLogout } from './commands/logout.js';
import type { LogoutBag } from './commonsTypes.js';
import { executeShowError } from './commands/showError.js';
import type { ShowErrorBag } from './commonsTypes.js';
import { executeClearError } from './commands/clearError.js';
import type { ClearErrorBag } from './commonsTypes.js';
import { executeRouteView } from './queries/routeView.js';
import type { RouteViewBag } from './commonsTypes.js';
import { executeShellView } from './queries/shellView.js';
import type { ShellViewBag } from './commonsTypes.js';

export type CommonsDispatchDeps = Runtime & DevExecuteFlag & {
    lookups: CommonsLookups
    effects: CommonsEffects
    gateways: CommonsGateways
    journal: Journal
    spawn: Spawn
    transaction: Transaction
    modules: CommonsModules
};

export async function dispatch(
    op: string,
    bag: unknown,
    deps: CommonsDispatchDeps
): Promise<unknown> {
    if (op === 'init') {
        return executeInit(bag as InitBag, deps);
    }
    if (op === 'loadApp') {
        return executeLoadApp(bag as LoadAppBag, deps);
    }
    if (op === 'changeFilter') {
        return executeChangeFilter(bag as ChangeFilterBag, deps);
    }
    if (op === 'selectCategory') {
        return executeSelectCategory(bag as SelectCategoryBag, deps);
    }
    if (op === 'startLogin') {
        return executeStartLogin(bag as StartLoginBag, deps);
    }
    if (op === 'completeLogin') {
        return executeCompleteLogin(bag as CompleteLoginBag, deps);
    }
    if (op === 'logout') {
        return executeLogout(bag as LogoutBag, deps);
    }
    if (op === 'showError') {
        return executeShowError(bag as ShowErrorBag, deps);
    }
    if (op === 'clearError') {
        return executeClearError(bag as ClearErrorBag, deps);
    }
    if (op === 'routeView') {
        return executeRouteView(bag as RouteViewBag, deps);
    }
    if (op === 'shellView') {
        return executeShellView(bag as ShellViewBag, deps);
    }
    throw new Error(`No dispatch handler for '${op}'`);
}
