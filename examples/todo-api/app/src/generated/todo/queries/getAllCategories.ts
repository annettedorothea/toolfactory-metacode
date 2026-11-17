import { journalWriter, type Journal } from '../../journal/journal.js';
import type { Runtime, SimulationFlag, DevExecuteFlag } from '../../utils/runtime.js';
import type { TodoGateways } from '../todoGateways.js';
import type { TodoLookups } from '../todoLookups.js';
import type { GetAllCategoriesBag, Category } from '../todoTypes.js';
import { BAG_VERSION } from '../todoTypes.js';

const MODULE = 'todo';
const QUERY = 'getAllCategories';

export type GetAllCategoriesDeps = Runtime & SimulationFlag & DevExecuteFlag & {
    lookups: TodoLookups
    gateways: TodoGateways
    journal: Journal
};

export type GetAllCategoriesCallOptions = {
    id?: string
    timestamp?: string
    credential?: string
};

export async function getAllCategories(
    deps: GetAllCategoriesDeps,
    options?: GetAllCategoriesCallOptions
): Promise<{ categories: Category[] }> {
    const bag: GetAllCategoriesBag = {
        id: options?.id ?? deps.uuid(),
        timestamp: options?.timestamp ?? deps.now(),
        bagVersion: BAG_VERSION,
        credential: options?.credential,
    };
    return executeGetAllCategories(bag, deps);
}

export async function executeGetAllCategories(
    bag: GetAllCategoriesBag,
    deps: GetAllCategoriesDeps
): Promise<{ categories: Category[] }> {
    const journal = journalWriter(deps, { module: MODULE, query: QUERY }, bag);
    try {
        await journal('start');

        bag.categories = await deps.lookups.allCategories();

        await journal('done');
        return { categories: bag.categories! };
    } catch (error) {
        try {
            await journal('failed', { error });
        } catch {
        }
        throw error;
    }
}
