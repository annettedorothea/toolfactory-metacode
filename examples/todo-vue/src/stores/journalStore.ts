import { defineStore } from 'pinia';
import { ref } from 'vue';
import type { JournalRecord } from '../generated/journal/journal.js';

export const useJournalStore = defineStore('journal', () => {
    const records = ref<JournalRecord[]>([]);

    function append(record: JournalRecord) {
        records.value.push(structuredClone(record));
    }

    function clear() {
        records.value = [];
    }

    return { records, append, clear };
});
