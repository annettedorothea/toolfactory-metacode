import { APP_VERSION, type Journal, type JournalStage } from '../../journal/journal.js';
import { requireBagFields } from '../../utils/requireBagFields.js';
import type { Runtime } from '../../utils/runtime.js';
import type { Transaction } from '../../utils/transaction.js';
import { clearDoneFunctions } from '../../../todo/clearDoneFunctions.js';
import type { TodoLookups } from '../todoLookups.js';
import type { TodoEffects } from '../todoEffects.js';
import type { TodoGateways } from '../todoGateways.js';
import type { ClearDoneBag, ClearDoneOutcome } from '../todoTypes.js';
import { BAG_VERSION } from '../todoTypes.js';

const MODULE = 'todo';
const COMMAND = 'clearDone';

export type ClearDoneDeps = Runtime & {
    lookups: TodoLookups
    effects: TodoEffects
    gateways: TodoGateways
    journal: Journal
    transaction: Transaction
};

export async function clearDone(
    categoryId: string,
    deps: ClearDoneDeps
): Promise<void> {
    const bag: ClearDoneBag = {
        id: deps.uuid(),
        timestamp: deps.now(),
        bagVersion: BAG_VERSION,
        categoryId,
    };
    let stage: JournalStage = 'beforePins';
    let outcome: ClearDoneOutcome;
    await deps.transaction.begin();
    try {
        await deps.journal.write({
            stage,
            module: MODULE,
            command: COMMAND,
            bagVersion: bag.bagVersion,
            appVersion: APP_VERSION,
            bag,
        });

        stage = 'beforeResolve';
        await deps.journal.write({
            stage,
            module: MODULE,
            command: COMMAND,
            bagVersion: bag.bagVersion,
            appVersion: APP_VERSION,
            bag,
        });

        stage = 'afterResolve';
        outcome = await clearDoneFunctions.resolve(bag, deps.lookups, deps.gateways);
        await deps.journal.write({
            stage,
            module: MODULE,
            command: COMMAND,
            bagVersion: bag.bagVersion,
            appVersion: APP_VERSION,
            bag,
            outcome,
        });
        if (outcome === 'success') {
            requireBagFields(bag, ['categoryId'] as const);
            await deps.effects.clearDone({
                categoryId: bag.categoryId,
            });
            stage = 'beforeReturn';
            await deps.journal.write({
                stage,
                module: MODULE,
                command: COMMAND,
                bagVersion: bag.bagVersion,
                appVersion: APP_VERSION,
                bag,
                outcome,
            });
            await deps.transaction.commit();
        } else {
            const _exhaustive: never = outcome;
            throw new Error(`Unhandled outcome '${_exhaustive}'`);
        }
    } catch (error) {
        try {
            await deps.journal.write({
                stage,
                module: MODULE,
                command: COMMAND,
                bagVersion: bag.bagVersion,
                appVersion: APP_VERSION,
                bag,
                error,
            });
        } catch {
        }
        await deps.transaction.rollback();
        throw error;
    }
    if (outcome === 'success') {
            return;
    }
    const _exhaustive: never = outcome;
    throw new Error(`Unhandled outcome '${_exhaustive}'`);
}

export async function applyClearDoneEffects(outcome: ClearDoneOutcome, bag: ClearDoneBag, effects: TodoEffects): Promise<void> {
    if (outcome === 'success') {
        requireBagFields(bag, ['categoryId'] as const);
        await effects.clearDone({
            categoryId: bag.categoryId,
        });
        return;
    }
    const _exhaustive: never = outcome;
    throw new Error(`Unhandled outcome '${_exhaustive}'`);
}
