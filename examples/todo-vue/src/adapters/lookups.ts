import type { TodoClientLookups } from '../generated/todoClient/todoClientLookups.js';
import { useTodoStore } from '../stores/todoStore.js';

export function createLookups(): TodoClientLookups {
    return {
        async draft() {
            return useTodoStore().draft;
        },
        async draftDueDate() {
            return useTodoStore().draftDueDate;
        },
        async categoryDraft() {
            return useTodoStore().categoryDraft;
        },
        async currentCategoryId() {
            return useTodoStore().categoryId;
        },
        async currentCategoryName() {
            return useTodoStore().categoryName;
        },
        async currentFilter() {
            return useTodoStore().filter;
        },
        async todos() {
            return useTodoStore().todos;
        },
        async categories() {
            return useTodoStore().categories;
        },
        async editingId() {
            return useTodoStore().editingId;
        },
        async editedDescription() {
            return useTodoStore().editedDescription;
        },
        async editedDueDate() {
            return useTodoStore().editedDueDate;
        },
        async editingCategoryId() {
            return useTodoStore().editingCategoryId;
        },
        async editedCategoryName() {
            return useTodoStore().editedCategoryName;
        }
    };
}
