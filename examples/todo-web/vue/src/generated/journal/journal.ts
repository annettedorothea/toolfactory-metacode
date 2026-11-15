import { bagForJournal } from '../utils/bagForJournal.js';

export const APP_VERSION = '0.0.1';

export type JournalStage = 'beforePins' | 'beforeResolve' | 'afterResolve' | 'beforeReturn';

export type JournalRecord<TBag extends object = object> = {
    stage: JournalStage
    module: string
    command?: string
    query?: string
    bagVersion: string
    appVersion: string
    simulation: boolean
    devExecute: boolean
    bag: TBag
    outcome?: string
    error?: unknown
};

export interface Journal {
    write<TBag extends object>(record: JournalRecord<TBag>): void | Promise<void>
}

export function journalWriter<TBag extends { bagVersion: string; credential?: string }>(
    deps: { journal: Journal; simulation: boolean; devExecute: boolean },
    target: { module: string; command?: string; query?: string },
    bag: TBag
) {
    return async (stage: JournalStage, extra: { outcome?: string; error?: unknown } = {}): Promise<void> => {
        await deps.journal.write({
            stage,
            ...target,
            bagVersion: bag.bagVersion,
            appVersion: APP_VERSION,
            simulation: deps.simulation,
            devExecute: deps.devExecute,
            bag: bagForJournal(bag, deps),
            ...extra
        });
    };
}
