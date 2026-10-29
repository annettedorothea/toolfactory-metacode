import type { Journal, JournalRecord, JournalStage } from './journal.js';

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
