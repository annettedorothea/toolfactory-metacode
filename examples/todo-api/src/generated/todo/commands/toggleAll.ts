import { APP_VERSION, type Journal, type JournalStage } from '../../journal/journal.js';
import { requireBagFields } from '../../utils/requireBagFields.js';
import type { Runtime } from '../../utils/runtime.js';
import type { Transaction } from '../../utils/transaction.js';
import { toggleAllFunctions } from '../../../todo/toggleAllFunctions.js';
import type { TodoLookups } from '../todoLookups.js';
import type { TodoEffects } from '../todoEffects.js';
import type { TodoGateways } from '../todoGateways.js';
import type { ToggleAllBag, ToggleAllOutcome } from '../todoTypes.js';
import { BAG_VERSION } from '../todoTypes.js';

const MODULE = 'todo';
const COMMAND = 'toggleAll';

export type ToggleAllDeps = Runtime & {
    lookups: TodoLookups
    effects: TodoEffects
    gateways: TodoGateways
    journal: Journal
    transaction: Transaction
};

export async function toggleAll(
    categoryId: string,
    deps: ToggleAllDeps
): Promise<void> {
    const bag: ToggleAllBag = {
        id: deps.uuid(),
        timestamp: deps.now(),
        bagVersion: BAG_VERSION,
        categoryId,
    };
    let stage: JournalStage = 'beforePins';
    let outcome: ToggleAllOutcome;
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
        bag.updatedDateTime = await toggleAllFunctions.pinUpdatedDateTime(bag, deps.lookups);
        await deps.journal.write({
            stage,
            module: MODULE,
            command: COMMAND,
            bagVersion: bag.bagVersion,
            appVersion: APP_VERSION,
            bag,
        });

        stage = 'afterResolve';
        outcome = await toggleAllFunctions.resolve(bag, deps.lookups, deps.gateways);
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
            requireBagFields(bag, ['ids', 'done', 'updatedDateTime'] as const);
            await deps.effects.toggleAll({
                ids: bag.ids,
                done: bag.done,
                updatedDateTime: bag.updatedDateTime,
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

export async function applyToggleAllEffects(outcome: ToggleAllOutcome, bag: ToggleAllBag, effects: TodoEffects): Promise<void> {
    if (outcome === 'success') {
        requireBagFields(bag, ['ids', 'done', 'updatedDateTime'] as const);
        await effects.toggleAll({
            ids: bag.ids,
            done: bag.done,
            updatedDateTime: bag.updatedDateTime,
        });
        return;
    }
    const _exhaustive: never = outcome;
    throw new Error(`Unhandled outcome '${_exhaustive}'`);
}
