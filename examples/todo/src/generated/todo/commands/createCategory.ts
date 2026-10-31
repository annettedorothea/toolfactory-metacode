import { APP_VERSION, type Journal, type JournalStage } from '../../journal/journal.js';
import { now } from '../../utils/now.js';
import { requireBagFields } from '../../utils/requireBagFields.js';
import type { Transaction } from '../../utils/transaction.js';
import { uuid } from '../../utils/uuid.js';
import { createCategoryFunctions } from '../../../todo/createCategoryFunctions.js';
import type { TodoLookups } from '../todoLookups.js';
import type { TodoEffects } from '../todoEffects.js';
import type { TodoGateways } from '../todoGateways.js';
import type { CreateCategoryBag, CreateCategoryOutcome, Category } from '../todoTypes.js';
import { BAG_VERSION } from '../todoTypes.js';

const MODULE = 'todo';
const COMMAND = 'createCategory';

export type CreateCategoryDeps = {
    lookups: TodoLookups
    effects: TodoEffects
    gateways: TodoGateways
    journal: Journal
    transaction: Transaction
};

export async function createCategory(
    categoryId: string,
    deps: CreateCategoryDeps
): Promise<{ category: Category }> {
    const bag: CreateCategoryBag = {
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
        await deps.journal.write({
            stage,
            module: MODULE,
            command: COMMAND,
            bagVersion: bag.bagVersion,
            appVersion: APP_VERSION,
            bag,
        });

        stage = 'afterResolve';
        const outcome: CreateCategoryOutcome = await createCategoryFunctions.resolve(bag, deps.lookups, deps.gateways);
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
            bag.category = await deps.effects.addCategory({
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
            return { category: bag.category! };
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

export async function applyCreateCategoryEffects(
    outcome: CreateCategoryOutcome,
    bag: CreateCategoryBag,
    effects: TodoEffects
): Promise<void> {
    if (outcome === 'success') {
        requireBagFields(bag, ['categoryId'] as const);
        bag.category = await effects.addCategory({
            categoryId: bag.categoryId,
        });
        return;
    }
    const _exhaustive: never = outcome;
    throw new Error(`Unhandled outcome '${_exhaustive}'`);
}
