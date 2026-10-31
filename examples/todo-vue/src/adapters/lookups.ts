import type { TodoClientLookups } from '../generated/todoClient/todoClientLookups.js';
import { useTodoStore } from '../stores/todoStore.js';

export function createLookups(): TodoClientLookups {
    return {
        async draft() {
            return useTodoStore().draft;
        },
        async currentCategoryId() {
            return useTodoStore().categoryId;
        },
        async currentFilter() {
            return useTodoStore().filter;
        },
        async todos() {
            return useTodoStore().todos;
        },
        async editingId() {
            return useTodoStore().editingId;
        },
        async editedDescription() {
            return useTodoStore().editedDescription;
        }
    };
}
