import { APP_VERSION, type Journal, type JournalStage } from '../../journal/journal.js';
import type { Runtime, SimulationFlag, DevExecuteFlag } from '../../utils/runtime.js';
import { getAllCategoriesFunctions } from '../../../todo/getAllCategoriesFunctions.js';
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
};

export async function getAllCategories(
    deps: GetAllCategoriesDeps,
    options?: GetAllCategoriesCallOptions
): Promise<{ categories: Category[] }> {
    const bag: GetAllCategoriesBag = {
        id: options?.id ?? deps.uuid(),
        timestamp: options?.timestamp ?? deps.now(),
        bagVersion: BAG_VERSION,
    };
    return executeGetAllCategories(bag, deps);
}

export async function executeGetAllCategories(
    bag: GetAllCategoriesBag,
    deps: GetAllCategoriesDeps
): Promise<{ categories: Category[] }> {
    let stage: JournalStage = 'beforePins';
    try {
        await deps.journal.write({
            stage,
            module: MODULE,
            query: QUERY,
            bagVersion: bag.bagVersion,
            appVersion: APP_VERSION,
            simulation: deps.simulation,
            devExecute: deps.devExecute,
            bag,
        });

        stage = 'beforeResolve';

        await getAllCategoriesFunctions.setCategories(bag, deps.lookups);

        stage = 'beforeReturn';
        await deps.journal.write({
            stage,
            module: MODULE,
            query: QUERY,
            bagVersion: bag.bagVersion,
            appVersion: APP_VERSION,
            simulation: deps.simulation,
            devExecute: deps.devExecute,
            bag,
        });
        return { categories: bag.categories! };
    } catch (error) {
        await deps.journal.write({
            stage,
            module: MODULE,
            query: QUERY,
            bagVersion: bag.bagVersion,
            appVersion: APP_VERSION,
            simulation: deps.simulation,
            devExecute: deps.devExecute,
            bag,
            error,
        });
        throw error;
    }
}
