import { APP_VERSION, type Journal, type JournalStage } from '../../journal/journal.js';
import { requireBagFields } from '../../utils/requireBagFields.js';
import { bagForJournal } from '../../utils/bagForJournal.js';
import type { Runtime, SimulationFlag, DevExecuteFlag } from '../../utils/runtime.js';
import type { Spawn } from '../../utils/spawn.js';
import type { Transaction } from '../../utils/transaction.js';
import { processOrderLineFunctions } from '../../../orders/processOrderLineFunctions.js';
import type { OrdersModules } from '../ordersApi.js';
import type { OrdersLookups } from '../ordersLookups.js';
import type { OrdersEffects } from '../ordersEffects.js';
import type { OrdersGateways } from '../ordersGateways.js';
import type { ProcessOrderLineBag, ProcessOrderLineOutcome } from '../ordersTypes.js';
import { BAG_VERSION } from '../ordersTypes.js';

const MODULE = 'orders';
const COMMAND = 'processOrderLine';

export type ProcessOrderLineDeps = Runtime & SimulationFlag & DevExecuteFlag & {
    lookups: OrdersLookups
    effects: OrdersEffects
    gateways: OrdersGateways
    journal: Journal
    spawn: Spawn
    transaction: Transaction
    modules: OrdersModules
};

export type ProcessOrderLineCallOptions = {
    id?: string
    timestamp?: string
    credential?: string
};

export async function processOrderLine(
    orderId: string,
    kind: string,
    categoryId: string,
    amount: number,
    deps: ProcessOrderLineDeps,
    options?: ProcessOrderLineCallOptions
): Promise<void> {
    const bag: ProcessOrderLineBag = {
        id: options?.id ?? deps.uuid(),
        timestamp: options?.timestamp ?? deps.now(),
        bagVersion: BAG_VERSION,
        credential: options?.credential,
        orderId,
        kind,
        categoryId,
        amount,
    };
    return executeProcessOrderLine(bag, deps);
}

export async function executeProcessOrderLine(
    bag: ProcessOrderLineBag,
    deps: ProcessOrderLineDeps
): Promise<void> {
    return deps.transaction.run('orders.processOrderLine', () => runProcessOrderLine(bag, deps));
}

async function runProcessOrderLine(
    bag: ProcessOrderLineBag,
    deps: ProcessOrderLineDeps
): Promise<void> {
    let stage: JournalStage = 'beforePins';
    let outcome: ProcessOrderLineOutcome;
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
        outcome = await processOrderLineFunctions.resolveOutcome(bag, deps.lookups);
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
        await applyProcessOrderLineEffects(outcome, bag, deps.effects);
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
        if (outcome === 'refund') {
            deps.spawn(() => deps.modules.orders.notifyAlert({ kind: bag.kind!, orderId: bag.orderId! }));
        }
        if (outcome === 'cancel') {
            deps.spawn(() => deps.modules.orders.notifyAlert({ kind: bag.kind!, orderId: bag.orderId! }));
        }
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
    if (outcome === 'purchase') {
            return;
    }
    if (outcome === 'refund') {
            return;
    }
    if (outcome === 'cancel') {
            return;
    }
    if (outcome === 'invalid') {
            return;
    }
    const _exhaustive: never = outcome;
    throw new Error(`Unhandled outcome '${_exhaustive}'`);
}

export async function applyProcessOrderLineEffects(outcome: ProcessOrderLineOutcome, bag: ProcessOrderLineBag, effects: OrdersEffects): Promise<void> {
    if (outcome === 'purchase') {
        requireBagFields(bag, ['orderId', 'categoryId', 'amount'] as const);
        bag.total = await effects.applyPurchase({
            orderId: bag.orderId,
            categoryId: bag.categoryId,
            amount: bag.amount,
        });
        return;
    }
    if (outcome === 'refund') {
        requireBagFields(bag, ['orderId', 'categoryId', 'amount'] as const);
        bag.total = await effects.applyRefund({
            orderId: bag.orderId,
            categoryId: bag.categoryId,
            amount: bag.amount,
        });
        return;
    }
    if (outcome === 'cancel') {
        requireBagFields(bag, ['orderId', 'categoryId'] as const);
        bag.total = await effects.applyCancel({
            orderId: bag.orderId,
            categoryId: bag.categoryId,
        });
        return;
    }
    if (outcome === 'invalid') {
        return;
    }
    const _exhaustive: never = outcome;
    throw new Error(`Unhandled outcome '${_exhaustive}'`);
}
