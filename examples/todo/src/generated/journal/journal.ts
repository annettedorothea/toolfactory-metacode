export type JournalStage = 'beforeInit' | 'beforeChoose' | 'beforeEffects' | 'afterEffects';

export type JournalRecord<TBag extends object = object> = {
    stage: JournalStage
    module: string
    operation: string
    version: string
    bag: TBag
    outcome?: string
    error?: unknown
    returns?: object
};

export interface Journal {
    write<TBag extends object>(record: JournalRecord<TBag>): void | Promise<void>
}
