import { APP_VERSION, type Journal, type JournalStage } from '../../journal/journal.js';
import { bagForJournal } from '../../utils/bagForJournal.js';
import type { Runtime, SimulationFlag, DevExecuteFlag } from '../../utils/runtime.js';
import type { TodoGateways } from '../todoGateways.js';
import type { TodoLookups } from '../todoLookups.js';
import type { GetUserNamesBag } from '../todoTypes.js';
import { BAG_VERSION } from '../todoTypes.js';

const MODULE = 'todo';
const QUERY = 'getUserNames';

export type GetUserNamesDeps = Runtime & SimulationFlag & DevExecuteFlag & {
    lookups: TodoLookups
    gateways: TodoGateways
    journal: Journal
};

export type GetUserNamesCallOptions = {
    id?: string
    timestamp?: string
    credential?: string
};

export async function getUserNames(
    deps: GetUserNamesDeps,
    options?: GetUserNamesCallOptions
): Promise<{ names: string[] }> {
    const bag: GetUserNamesBag = {
        id: options?.id ?? deps.uuid(),
        timestamp: options?.timestamp ?? deps.now(),
        bagVersion: BAG_VERSION,
        credential: options?.credential,
    };
    return executeGetUserNames(bag, deps);
}

export async function executeGetUserNames(
    bag: GetUserNamesBag,
    deps: GetUserNamesDeps
): Promise<{ names: string[] }> {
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
            bag: bagForJournal(bag, deps),
        });

        stage = 'beforeResolve';

        if (deps.simulation) {
            if (bag.names === undefined) {
                throw new Error('simulation: missing gateway stub names');
            }
        } else {
            if (bag.names !== undefined) {
                throw new Error('gateway stub present but simulation is off: names');
            }
            bag.names = await deps.gateways.listUserNames();
        }

        stage = 'beforeReturn';
        await deps.journal.write({
            stage,
            module: MODULE,
            query: QUERY,
            bagVersion: bag.bagVersion,
            appVersion: APP_VERSION,
            simulation: deps.simulation,
            devExecute: deps.devExecute,
            bag: bagForJournal(bag, deps),
        });
        return { names: bag.names! };
    } catch (error) {
        try {
            await deps.journal.write({
                stage,
                module: MODULE,
                query: QUERY,
                bagVersion: bag.bagVersion,
                appVersion: APP_VERSION,
                simulation: deps.simulation,
                devExecute: deps.devExecute,
                bag: bagForJournal(bag, deps),
                error,
            });
        } catch {
        }
        throw error;
    }
}
