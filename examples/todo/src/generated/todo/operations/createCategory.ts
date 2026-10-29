import type { Journal } from '../../journal/journal.js';
import { now } from '../../utils/now.js';
import { uuid } from '../../utils/uuid.js';
import { createCategoryFunctions } from '../../../todo/createCategoryFunctions.js';
import type { TodoEffects, TodoViews } from '../todoPorts.js';
import type { CreateCategoryBag, CreateCategoryOutcome } from '../todoTypes.js';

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
): Promise<void> {
    const bag: CreateCategoryBag = {
        id: uuid(),
        timestamp: now(),
        categoryId,
    };

    await deps.journal.init({
        module: MODULE,
        operation: OPERATION,
        bag: { ...bag }
    });

    let outcome: CreateCategoryOutcome;
    try {
        outcome = await createCategoryFunctions.choose(bag, deps.views);

        await deps.journal.choose({
            module: MODULE,
            operation: OPERATION,
            bag: { ...bag },
            outcome
        });
    } catch (error) {
        await deps.journal.choose({
            module: MODULE,
            operation: OPERATION,
            bag: { ...bag },
            error
        });
        throw error;
    }

    if (outcome === 'success') {
        await deps.effects.addCategory({
            categoryId: bag.categoryId!,
        });

        await deps.journal.effect({
            module: MODULE,
            operation: OPERATION,
            bag: { ...bag },
            outcome
        });

        return;
    }

    const _exhaustive: never = outcome;
    throw new Error(`Unhandled outcome '${_exhaustive}'`);
}
