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
