import { defineStore } from 'pinia';
import { computed, ref } from 'vue';
import type { TodoItem } from '../generated/todoClient/todoClientTypes.js';

export const useTodoStore = defineStore('todo', () => {
    const categoryId = ref('');
    const filter = ref<'all' | 'open' | 'done'>('all');
    const draft = ref('');
    const todos = ref<TodoItem[]>([]);
    const editingId = ref('');
    const editedDescription = ref('');

    const visibleTodos = computed(() => {
        if (filter.value === 'open') {
            return todos.value.filter((t) => !t.done);
        }
        if (filter.value === 'done') {
            return todos.value.filter((t) => t.done);
        }
        return todos.value;
    });

    const itemsLeft = computed(() => todos.value.filter((t) => !t.done).length);

    const itemsLeftLabel = computed(() => {
        const n = itemsLeft.value;
        return n === 1 ? '1 item left' : `${n} items left`;
    });

    const allDone = computed(
        () => todos.value.length > 0 && todos.value.every((t) => t.done)
    );

    return {
        categoryId,
        filter,
        draft,
        todos,
        editingId,
        editedDescription,
        visibleTodos,
        itemsLeft,
        itemsLeftLabel,
        allDone
    };
});
