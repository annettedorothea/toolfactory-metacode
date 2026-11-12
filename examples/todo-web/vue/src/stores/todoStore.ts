import { defineStore } from 'pinia';
import { computed, ref } from 'vue';
import type { Category } from '../generated/categories/categoriesTypes.js';
import type { TodoItem } from '../generated/todos/todosTypes.js';

export const useTodoStore = defineStore('todo', () => {
    const categoryId = ref('');
    const categoryName = ref('');
    const filter = ref<'all' | 'open' | 'done'>('all');
    const draft = ref('');
    const draftDueDate = ref('');
    const draftAssignee = ref('');
    const categoryDraft = ref('');
    const todos = ref<TodoItem[]>([]);
    const categories = ref<Category[]>([]);
    const userNames = ref<string[]>([]);
    const editingId = ref('');
    const editedDescription = ref('');
    const editedDueDate = ref('');
    const editingCategoryId = ref('');
    const editedCategoryName = ref('');
    const loading = ref<Record<string, number>>({});

    function bumpLoading(id: string, delta: 1 | -1) {
        const next = Math.max(0, (loading.value[id] ?? 0) + delta);
        loading.value = { ...loading.value, [id]: next };
    }

    const appLoading = computed(() => (loading.value.app ?? 0) > 0);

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

    const allDone = computed(() => todos.value.length > 0 && todos.value.every((t) => t.done));

    return {
        categoryId,
        categoryName,
        filter,
        draft,
        draftDueDate,
        draftAssignee,
        categoryDraft,
        todos,
        categories,
        userNames,
        editingId,
        editedDescription,
        editedDueDate,
        editingCategoryId,
        editedCategoryName,
        loading,
        bumpLoading,
        appLoading,
        visibleTodos,
        itemsLeft,
        itemsLeftLabel,
        allDone
    };
});
