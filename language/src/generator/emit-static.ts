/** Static runtime artefacts — emitted as templates, never copied from disk. */

export function emitUuid(): string {
    return `import { randomUUID } from 'node:crypto';

export function uuid(): string {
    return randomUUID();
}
`;
}

export function emitNow(): string {
    return `export function now(): string {
    return new Date().toISOString();
}
`;
}

export function emitJournal(): string {
    return `/** Current bag snapshot written by generated orchestration. */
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
`;
}

export function emitJournalTestHelpers(): string {
    return `import type { Journal, JournalRecord, JournalStage } from './journal.js';

export type SpyJournal = Journal & {
    records: JournalRecord[]
};

export function createSpyJournal(): SpyJournal {
    const journal: SpyJournal = {
        records: [],
        init(record) {
            journal.records.push({ ...record, stage: 'init' });
        },
        choose(record) {
            journal.records.push({ ...record, stage: 'choose' });
        },
        effect(record) {
            journal.records.push({ ...record, stage: 'effect' });
        }
    };
    return journal;
}

export function journalStages(journal: SpyJournal, operation: string): JournalStage[] {
    return journal.records.filter(r => r.operation === operation).map(r => r.stage);
}

export function clearJournal(journal: SpyJournal): void {
    journal.records.length = 0;
}
`;
}

export function emitIndex(): string {
    return `export { uuid } from './generated/utils/uuid.js';
export { now } from './generated/utils/now.js';
export type { Journal, JournalBag, JournalRecord, JournalStage } from './generated/journal/journal.js';
`;
}
