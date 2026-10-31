import type { TodoClientEffects } from '../generated/todoClient/todoClientEffects.js';
import { useTodoStore } from '../stores/todoStore.js';

export function createEffects(): TodoClientEffects {
    return {
        async setRoute({ categoryId, filter }) {
            const store = useTodoStore();
            const normalized = filter === 'open' || filter === 'done' ? filter : 'all';
            store.categoryId = categoryId;
            store.filter = normalized;
            const next = `#/${categoryId}/${normalized}`;
            if (window.location.hash !== next) {
                window.location.hash = next;
            }
        },
        async setTodos({ todoList }) {
            useTodoStore().todos = todoList;
        },
        async setDraft({ value }) {
            useTodoStore().draft = value;
        },
        async clearDraft() {
            useTodoStore().draft = '';
        },
        async beginEdit({ todoId, description }) {
            const store = useTodoStore();
            store.editingId = todoId;
            store.editedDescription = description;
        },
        async setEditedDescription({ description }) {
            useTodoStore().editedDescription = description;
        },
        async endEdit() {
            const store = useTodoStore();
            store.editingId = '';
            store.editedDescription = '';
        }
    };
}
