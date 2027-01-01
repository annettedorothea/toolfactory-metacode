import type { Journal, JournalRecord } from '../generated/journal/journal.js';

export function createMemoryJournal(): Journal {
    const records: JournalRecord[] = [];
    return {
        write(record) {
            records.push(record);
        }
    };
}
