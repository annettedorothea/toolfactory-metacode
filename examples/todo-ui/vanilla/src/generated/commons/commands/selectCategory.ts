import { journalWriter, type Journal } from '../../journal/journal.js';
import { requireBagFields } from '../../utils/requireBagFields.js';
import type { Runtime, DevExecuteFlag } from '../../utils/runtime.js';
import type { Spawn } from '../../utils/spawn.js';
import type { Transaction } from '../../utils/transaction.js';
import type { CommonsModules } from '../commonsApi.js';
import type { CommonsLookups } from '../commonsLookups.js';
import type { CommonsEffects } from '../commonsEffects.js';
import type { CommonsGateways } from '../commonsGateways.js';
import type { SelectCategoryBag, SelectCategoryOutcome } from '../commonsTypes.js';
import { BAG_VERSION } from '../commonsTypes.js';

const MODULE = 'commons';
const COMMAND = 'selectCategory';

export type SelectCategoryDeps = Runtime & DevExecuteFlag & {
    lookups: CommonsLookups
    effects: CommonsEffects
    gateways: CommonsGateways
    journal: Journal
    spawn: Spawn
    transaction: Transaction
    modules: CommonsModules
};

export type SelectCategoryCallOptions = {
    id?: string
    timestamp?: string
    credential?: string
};

export async function selectCategory(
    categoryId: string,
    deps: SelectCategoryDeps,
    options?: SelectCategoryCallOptions
): Promise<void> {
    const bag: SelectCategoryBag = {
        id: options?.id ?? deps.uuid(),
        timestamp: options?.timestamp ?? deps.now(),
        bagVersion: BAG_VERSION,
        credential: options?.credential,
        categoryId,
    };
    return executeSelectCategory(bag, deps);
}

export async function executeSelectCategory(
    bag: SelectCategoryBag,
    deps: SelectCategoryDeps
): Promise<void> {
    return deps.transaction.run('commons.selectCategory', () => runSelectCategory(bag, deps));
}

async function runSelectCategory(
    bag: SelectCategoryBag,
    deps: SelectCategoryDeps
): Promise<void> {
    const journal = journalWriter(deps, { module: MODULE, command: COMMAND }, bag);
    let outcome: SelectCategoryOutcome;
    try {
        await journal('start');
        await journal('pinned');

        bag.category = await deps.lookups.categoryById(bag.categoryId!);
        bag.categoryName = bag.category!.name;
        bag.filter = await deps.lookups.filter();

        outcome = 'success';
        await journal('resolved', { outcome });
        await applySelectCategoryEffects(outcome, bag, deps.effects);
        await journal('done', { outcome });
        if (outcome === 'success') {
            await deps.modules.todos.reloadTodos({}, { timestamp: bag.timestamp, credential: bag.credential });
        }
    } catch (error) {
        try {
            await journal('failed', { error });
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

export async function applySelectCategoryEffects(outcome: SelectCategoryOutcome, bag: SelectCategoryBag, effects: CommonsEffects): Promise<void> {
    if (outcome === 'success') {
        requireBagFields(bag, ['categoryId', 'categoryName', 'filter'] as const);
        await effects.setRoute({
            categoryId: bag.categoryId,
            categoryName: bag.categoryName,
            filter: bag.filter,
        });
        return;
    }
    const _exhaustive: never = outcome;
    throw new Error(`Unhandled outcome '${_exhaustive}'`);
}
