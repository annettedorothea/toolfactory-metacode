import type { Journal, JournalStage } from '../../journal/journal.js';
import { now } from '../../utils/now.js';
import { requireBagFields } from '../../utils/requireBagFields.js';
import { uuid } from '../../utils/uuid.js';
import { createCategoryFunctions } from '../../../todo/createCategoryFunctions.js';
import type { TodoLookups } from '../todoLookups.js';
import type { TodoEffects } from '../todoEffects.js';
import type { TodoGateways } from '../todoGateways.js';
import type { CreateCategoryBag, CreateCategoryOutcome, CreateCategoryReturnBag, Category } from '../todoTypes.js';
import { MODULE_VERSION } from '../todoTypes.js';

const MODULE = 'todo';
const COMMAND = 'createCategory';

export type CreateCategoryDeps = {
    lookups: TodoLookups
    effects: TodoEffects
    gateways: TodoGateways
    journal: Journal
};

export async function applyCreateCategoryEffects(
    outcome: CreateCategoryOutcome,
    bag: CreateCategoryBag,
    effects: TodoEffects
): Promise<CreateCategoryReturnBag> {
    const returns: CreateCategoryReturnBag = {};
    if (outcome === 'success') {
        requireBagFields(bag, ['categoryId', 'description'] as const);
        returns.addCategory = await effects.addCategory({
            categoryId: bag.categoryId,
            description: bag.description,
        });
        return returns;
    }
    const _exhaustive: never = outcome;
    throw new Error(`Unhandled outcome '${_exhaustive}'`);
}

export async function createCategory(
    categoryId: string,
    description: string,
    deps: CreateCategoryDeps
): Promise<Category | undefined> {
    const bag: CreateCategoryBag = {
        id: uuid(),
        timestamp: now(),
        version: MODULE_VERSION,
        categoryId,
        description,
    };
    let stage: JournalStage = 'beforeInit';
    try {
        await deps.journal.write({
            stage,
            module: MODULE,
            command: COMMAND,
            version: bag.version,
            bag,
        });

        stage = 'beforeChoose';
        await deps.journal.write({
            stage,
            module: MODULE,
            command: COMMAND,
            version: bag.version,
            bag,
        });

        stage = 'beforeEffects';
        const outcome: CreateCategoryOutcome = await createCategoryFunctions.choose(bag, deps.lookups, deps.gateways);
        await deps.journal.write({
            stage,
            module: MODULE,
            command: COMMAND,
            version: bag.version,
            bag,
            outcome,
        });
        if (outcome === 'success') {
            const returnBag = await applyCreateCategoryEffects(outcome, bag, deps.effects);
            stage = 'afterEffects';
            await deps.journal.write({
                stage,
                module: MODULE,
                command: COMMAND,
                version: bag.version,
                bag,
                outcome,
                returns: returnBag,
            });
            return returnBag.addCategory;
        }
        const _exhaustive: never = outcome;
        throw new Error(`Unhandled outcome '${_exhaustive}'`);
    } catch (error) {
        await deps.journal.write({
            stage,
            module: MODULE,
            command: COMMAND,
            version: bag.version,
            bag,
            error,
        });
        throw error;
    }
}
