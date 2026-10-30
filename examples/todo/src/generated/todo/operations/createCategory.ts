import type { Journal, JournalStage } from '../../journal/journal.js';
import { now } from '../../utils/now.js';
import { requireBagFields } from '../../utils/requireBagFields.js';
import { uuid } from '../../utils/uuid.js';
import { createCategoryFunctions } from '../../../todo/createCategoryFunctions.js';
import type { TodoEffects, TodoViews } from '../todoPorts.js';
import type { CreateCategoryBag, CreateCategoryOutcome,  } from '../todoTypes.js';

const MODULE = 'todo';
const OPERATION = 'createCategory';

export type CreateCategoryDeps = {
    views: TodoViews
    effects: TodoEffects
    journal: Journal
};

export async function createCategory(
    categoryId: string,
    deps: CreateCategoryDeps
): Promise<{ categoryId: string }> {
    const bag: CreateCategoryBag = {
        id: uuid(),
        timestamp: now(),
        categoryId,
    };
    let stage: JournalStage = 'beforeInit';
    try {
        await deps.journal.write({
            stage,
            module: MODULE,
            operation: OPERATION,
            bag
        });

        stage = 'beforeChoose';
        await deps.journal.write({
            stage,
            module: MODULE,
            operation: OPERATION,
            bag
        });

        stage = 'beforeEffects';
        const outcome: CreateCategoryOutcome = await createCategoryFunctions.choose(bag, deps.views);
        await deps.journal.write({
            stage,
            module: MODULE,
            operation: OPERATION,
            bag,
            outcome
        });
        if (outcome === 'success') {
            requireBagFields(bag, ['categoryId'] as const);
            await deps.effects.addCategory({
                categoryId: bag.categoryId,
            });
            requireBagFields(bag, ['categoryId'] as const);
            return { categoryId: bag.categoryId };
        }
        const _exhaustive: never = outcome;
        throw new Error(`Unhandled outcome '${_exhaustive}'`);
    } catch (error) {
        await deps.journal.write({
            stage,
            module: MODULE,
            operation: OPERATION,
            bag,
            error
        });
        throw error;
    }
}
