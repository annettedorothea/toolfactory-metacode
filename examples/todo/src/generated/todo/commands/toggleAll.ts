import { APP_VERSION, type Journal, type JournalStage } from '../../journal/journal.js';
import { now } from '../../utils/now.js';
import { requireBagFields } from '../../utils/requireBagFields.js';
import type { Transaction } from '../../utils/transaction.js';
import { uuid } from '../../utils/uuid.js';
import { toggleAllFunctions } from '../../../todo/toggleAllFunctions.js';
import type { TodoLookups } from '../todoLookups.js';
import type { TodoEffects } from '../todoEffects.js';
import type { TodoGateways } from '../todoGateways.js';
import type { ToggleAllBag, ToggleAllOutcome } from '../todoTypes.js';
import { BAG_VERSION } from '../todoTypes.js';

const MODULE = 'todo';
const COMMAND = 'toggleAll';

export type ToggleAllDeps = {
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
        id: uuid(),
        timestamp: now(),
        bagVersion: BAG_VERSION,
        categoryId,
    };
    let stage: JournalStage = 'beforePins';
    try {
        await deps.transaction.begin();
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
        const outcome: ToggleAllOutcome = await toggleAllFunctions.resolve(bag, deps.lookups, deps.gateways);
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
            return;
        }
        const _exhaustive: never = outcome;
        throw new Error(`Unhandled outcome '${_exhaustive}'`);
    } catch (error) {
        await deps.journal.write({
            stage,
            module: MODULE,
            command: COMMAND,
            bagVersion: bag.bagVersion,
            appVersion: APP_VERSION,
            bag,
            error,
        });
        await deps.transaction.rollback();
        throw error;
    }
}

export async function applyToggleAllEffects(
    outcome: ToggleAllOutcome,
    bag: ToggleAllBag,
    effects: TodoEffects
): Promise<void> {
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
