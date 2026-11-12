import type { TodoClientLookups } from '../generated/todoClient/todoClientLookups.js';
import { getState } from './todoStore.js';

export function createLookups(): TodoClientLookups {
    return {
        async draft() {
            return getState().draft;
        },
        async draftDueDate() {
            return getState().draftDueDate;
        },
        async categoryDraft() {
            return getState().categoryDraft;
        },
        async currentCategoryId() {
            return getState().categoryId;
        },
        async currentCategoryName() {
            return getState().categoryName;
        },
        async currentFilter() {
            return getState().filter;
        },
        async todos() {
            return getState().todos;
        },
        async categories() {
            return getState().categories;
        },
        async editingId() {
            return getState().editingId;
        },
        async editedDescription() {
            return getState().editedDescription;
        },
        async editedDueDate() {
            return getState().editedDueDate;
        },
        async editingCategoryId() {
            return getState().editingCategoryId;
        },
        async editedCategoryName() {
            return getState().editedCategoryName;
        }
    };
}
