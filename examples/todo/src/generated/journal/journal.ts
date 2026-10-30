export type JournalStage = 'beforeInit' | 'beforeChoose' | 'beforeEffects';

export type JournalRecord<TBag extends object = object> = {
    stage: JournalStage
    module: string
    operation: string
    version: string
    bag: TBag
    outcome?: string
    error?: unknown
};

export interface Journal {
    write<TBag extends object>(record: JournalRecord<TBag>): void | Promise<void>
}
