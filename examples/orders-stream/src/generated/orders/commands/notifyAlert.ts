import { APP_VERSION, type Journal, type JournalStage } from '../../journal/journal.js';
import { requireBagFields } from '../../utils/requireBagFields.js';
import { bagForJournal } from '../../utils/bagForJournal.js';
import type { Runtime, SimulationFlag, DevExecuteFlag } from '../../utils/runtime.js';
import type { Spawn } from '../../utils/spawn.js';
import type { Transaction } from '../../utils/transaction.js';
import { notifyAlertFunctions } from '../../../orders/notifyAlertFunctions.js';
import type { OrdersModules } from '../ordersApi.js';
import type { OrdersLookups } from '../ordersLookups.js';
import type { OrdersEffects } from '../ordersEffects.js';
import type { OrdersGateways } from '../ordersGateways.js';
import type { NotifyAlertBag, NotifyAlertOutcome } from '../ordersTypes.js';
import { BAG_VERSION } from '../ordersTypes.js';

const MODULE = 'orders';
const COMMAND = 'notifyAlert';

export type NotifyAlertDeps = Runtime & SimulationFlag & DevExecuteFlag & {
    lookups: OrdersLookups
    effects: OrdersEffects
    gateways: OrdersGateways
    journal: Journal
    spawn: Spawn
    transaction: Transaction
    modules: OrdersModules
};

export type NotifyAlertCallOptions = {
    id?: string
    timestamp?: string
    credential?: string
};

export async function notifyAlert(
    kind: string,
    orderId: string,
    deps: NotifyAlertDeps,
    options?: NotifyAlertCallOptions
): Promise<void> {
    const bag: NotifyAlertBag = {
        id: options?.id ?? deps.uuid(),
        timestamp: options?.timestamp ?? deps.now(),
        bagVersion: BAG_VERSION,
        credential: options?.credential,
        kind,
        orderId,
    };
    return executeNotifyAlert(bag, deps);
}

export async function executeNotifyAlert(
    bag: NotifyAlertBag,
    deps: NotifyAlertDeps
): Promise<void> {
    return deps.transaction.run('orders.notifyAlert', () => runNotifyAlert(bag, deps));
}

async function runNotifyAlert(
    bag: NotifyAlertBag,
    deps: NotifyAlertDeps
): Promise<void> {
    let stage: JournalStage = 'beforePins';
    let outcome: NotifyAlertOutcome;
    try {
        await deps.journal.write({
            stage,
            module: MODULE,
            command: COMMAND,
            bagVersion: bag.bagVersion,
            appVersion: APP_VERSION,
            simulation: deps.simulation,
            devExecute: deps.devExecute,
            bag: bagForJournal(bag, deps),
        });

        stage = 'beforeResolve';
        await deps.journal.write({
            stage,
            module: MODULE,
            command: COMMAND,
            bagVersion: bag.bagVersion,
            appVersion: APP_VERSION,
            simulation: deps.simulation,
            devExecute: deps.devExecute,
            bag: bagForJournal(bag, deps),
        });


        stage = 'afterResolve';
        outcome = await notifyAlertFunctions.resolveOutcome(bag, deps.lookups);
        await deps.journal.write({
            stage,
            module: MODULE,
            command: COMMAND,
            bagVersion: bag.bagVersion,
            appVersion: APP_VERSION,
            simulation: deps.simulation,
            devExecute: deps.devExecute,
            bag: bagForJournal(bag, deps),
            outcome,
        });
        await applyNotifyAlertEffects(outcome, bag, deps.effects);
        stage = 'beforeReturn';
        await deps.journal.write({
            stage,
            module: MODULE,
            command: COMMAND,
            bagVersion: bag.bagVersion,
            appVersion: APP_VERSION,
            simulation: deps.simulation,
            devExecute: deps.devExecute,
            bag: bagForJournal(bag, deps),
            outcome,
        });
    } catch (error) {
        try {
            await deps.journal.write({
                stage,
                module: MODULE,
                command: COMMAND,
                bagVersion: bag.bagVersion,
                appVersion: APP_VERSION,
                simulation: deps.simulation,
                devExecute: deps.devExecute,
                bag: bagForJournal(bag, deps),
                error,
            });
        } catch {
        }
        throw error;
    }
    if (outcome === 'success') {
            return;
    }
    const _exhaustive: never = outcome;
    throw new Error(`Unhandled outcome '${_exhaustive}'`);
}

export async function applyNotifyAlertEffects(outcome: NotifyAlertOutcome, bag: NotifyAlertBag, effects: OrdersEffects): Promise<void> {
    if (outcome === 'success') {
        requireBagFields(bag, ['kind', 'orderId'] as const);
        await effects.recordAlert({
            kind: bag.kind,
            orderId: bag.orderId,
        });
        return;
    }
    const _exhaustive: never = outcome;
    throw new Error(`Unhandled outcome '${_exhaustive}'`);
}
