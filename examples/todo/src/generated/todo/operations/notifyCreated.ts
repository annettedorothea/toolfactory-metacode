import type { Journal } from '../../journal/journal.js';
import { now } from '../../utils/now.js';
import { uuid } from '../../utils/uuid.js';
import { notifyCreatedFunctions } from '../../../todo/notifyCreatedFunctions.js';
import type { TodoEffects, TodoViews } from '../todoPorts.js';
import type { NotifyCreatedBag, NotifyCreatedOutcome } from '../todoTypes.js';

const MODULE = 'todo';
const OPERATION = 'notifyCreated';

export type NotifyCreatedDeps = {
    views: TodoViews
    effects: TodoEffects
    journal: Journal
};

export async function notifyCreated(
    deps: NotifyCreatedDeps
): Promise<void> {
    const bag: NotifyCreatedBag = {
        id: uuid(),
        timestamp: now(),
    };

    await deps.journal.init({
        module: MODULE,
        operation: OPERATION,
        bag: { ...bag }
    });

    let outcome: NotifyCreatedOutcome;
    try {
        outcome = await notifyCreatedFunctions.choose(bag, deps.views);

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
        await deps.effects.markTodoCreated();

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
