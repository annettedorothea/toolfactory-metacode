/** Current bag snapshot written by generated orchestration. */
export type JournalBag = Record<string, unknown>;

export type JournalStage = 'init' | 'choose' | 'effect';

export type JournalRecord = {
    stage: JournalStage
    module: string
    operation: string
    bag: JournalBag
    outcome?: string
    error?: unknown
};

/**
 * Persistence lives outside generated code.
 * Call sites pass the current payload bag after each stage.
 */
export interface Journal {
    init(record: Omit<JournalRecord, 'stage' | 'outcome' | 'error'>): void | Promise<void>
    choose(record: Omit<JournalRecord, 'stage'>): void | Promise<void>
    effect(record: Omit<JournalRecord, 'stage' | 'error'>): void | Promise<void>
}
