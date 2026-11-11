<script setup lang="ts">
import { storeToRefs } from 'pinia';
import { onMounted, onUnmounted } from 'vue';
import { createAppDeps, routeFromPath } from './adapters/deps.js';
import { useTodoStore } from './stores/todoStore.js';

const store = useTodoStore();
const {
    draft,
    draftDueDate,
    categoryDraft,
    visibleTodos,
    itemsLeftLabel,
    filter,
    editingId,
    editedDescription,
    editedDueDate,
    allDone,
    categoryId,
    categoryName,
    categories,
    editingCategoryId,
    editedCategoryName,
    appLoading
} = storeToRefs(store);

const deps = createAppDeps();
const todo = deps.modules.todoClient;
const simulation = import.meta.env.VITE_METACODE_SIMULATION === '1';

type DueStatus = 'none' | 'overdue' | 'today' | 'upcoming';

function todayKey(): string {
    const now = new Date();
    const y = now.getFullYear();
    const m = String(now.getMonth() + 1).padStart(2, '0');
    const d = String(now.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
}

function dueDayKey(dueDate: string): string {
    return dueDate.length >= 10 ? dueDate.slice(0, 10) : dueDate;
}

function dueStatus(dueDate: string | undefined, done: boolean): DueStatus {
    if (!dueDate || done) {
        return 'none';
    }
    const due = dueDayKey(dueDate);
    const today = todayKey();
    if (due < today) {
        return 'overdue';
    }
    if (due === today) {
        return 'today';
    }
    return 'upcoming';
}

async function bootstrap() {
    const route = routeFromPath();
    await todo.init({ categoryName: route.categoryName, filter: route.filter });
}

async function onDraftInput(event: Event) {
    await todo.newTodoChanged({ value: (event.target as HTMLInputElement).value });
}

async function onDraftDueDateInput(event: Event) {
    await todo.newTodoDueDateChanged({ value: (event.target as HTMLInputElement).value });
}

function keyCodeOf(event: KeyboardEvent): number {
    if (event.key === 'Enter') return 13;
    if (event.key === 'Escape') return 27;
    return event.keyCode;
}

async function onDraftKey(event: KeyboardEvent) {
    await todo.newTodoKeyPressed({
        keyCode: keyCodeOf(event),
        description: store.draft,
        dueDate: store.draftDueDate,
        categoryId: store.categoryId,
        categoryName: store.categoryName,
        filter: store.filter
    });
}

async function onToggle(todoId: string) {
    await todo.toggleTodo({
        todoId,
        categoryId: store.categoryId,
        categoryName: store.categoryName,
        filter: store.filter
    });
}

async function onToggleAll() {
    await todo.toggleAll({
        categoryId: store.categoryId,
        categoryName: store.categoryName,
        filter: store.filter
    });
}

async function onDelete(todoId: string) {
    await todo.deleteTodo({
        todoId,
        categoryId: store.categoryId,
        categoryName: store.categoryName,
        filter: store.filter
    });
}

async function onClearDone() {
    await todo.clearDone({
        categoryId: store.categoryId,
        categoryName: store.categoryName,
        filter: store.filter
    });
}

async function onFilter(next: 'all' | 'open' | 'done') {
    await todo.changeFilter({
        categoryId: store.categoryId,
        categoryName: store.categoryName,
        filter: next
    });
}

async function onEdit(todoId: string, description: string, dueDate?: string) {
    await todo.editTodo({ todoId, description, dueDate: dueDate ?? '' });
}

async function onEditedInput(event: Event) {
    await todo.editedTodoChanged({ description: (event.target as HTMLInputElement).value });
}

async function onEditedDueDateInput(event: Event) {
    await todo.editedTodoDueDateChanged({ dueDate: (event.target as HTMLInputElement).value });
}

async function onEditedKey(event: KeyboardEvent, todoId: string) {
    await todo.editedTodoKeyPressed({
        keyCode: keyCodeOf(event),
        todoId,
        description: store.editedDescription,
        dueDate: store.editedDueDate,
        categoryId: store.categoryId,
        categoryName: store.categoryName,
        filter: store.filter
    });
}

async function onSelectCategory(nextId: string, nextName: string) {
    await todo.selectCategory({
        categoryId: nextId,
        categoryName: nextName,
        filter: store.filter
    });
}

async function onCategoryDraftInput(event: Event) {
    await todo.newCategoryChanged({ value: (event.target as HTMLInputElement).value });
}

async function onCategoryDraftKey(event: KeyboardEvent) {
    await todo.newCategoryKeyPressed({
        keyCode: keyCodeOf(event),
        name: store.categoryDraft,
        filter: store.filter
    });
}

async function onEditCategory(id: string, name: string) {
    await todo.editCategory({ categoryId: id, name });
}

async function onEditedCategoryInput(event: Event) {
    await todo.editedCategoryChanged({ name: (event.target as HTMLInputElement).value });
}

async function onEditedCategoryKey(event: KeyboardEvent, id: string) {
    await todo.editedCategoryKeyPressed({
        keyCode: keyCodeOf(event),
        targetCategoryId: id,
        name: store.editedCategoryName,
        activeCategoryId: store.categoryId,
        filter: store.filter
    });
}

async function onDeleteCategory(id: string) {
    await todo.removeCategory({
        targetCategoryId: id,
        activeCategoryId: store.categoryId,
        filter: store.filter
    });
}

function onPopState() {
    void bootstrap();
}

onMounted(() => {
    void bootstrap();
    window.addEventListener('popstate', onPopState);
});

onUnmounted(() => {
    window.removeEventListener('popstate', onPopState);
});
</script>

<template>
    <div class="shell" :aria-busy="appLoading">
        <p class="brand">
            todos
            <span v-if="simulation" class="mode-badge">simulation</span>
            <span v-if="appLoading" class="loading-badge">Loading…</span>
        </p>
        <p class="lede">
            MetaCode client — Pinia holds state, Vue only renders and fires commands.
        </p>

        <div class="layout" :class="{ 'is-loading': appLoading }">
            <aside class="sidebar">
                <p class="sidebar-title">Categories</p>
                <ul class="category-list">
                    <li
                        v-for="category in categories"
                        :key="category.categoryId"
                        :class="{
                            selected: category.categoryId === categoryId,
                            editing: editingCategoryId === category.categoryId
                        }"
                    >
                        <button
                            v-if="editingCategoryId !== category.categoryId"
                            type="button"
                            class="category-link"
                            @click="onSelectCategory(category.categoryId, category.name)"
                            @dblclick="onEditCategory(category.categoryId, category.name)"
                        >
                            {{ category.name }}
                        </button>
                        <input
                            v-else
                            class="category-edit"
                            :value="editedCategoryName"
                            @input="onEditedCategoryInput"
                            @keydown="onEditedCategoryKey($event, category.categoryId)"
                        />
                        <button
                            v-if="editingCategoryId !== category.categoryId"
                            type="button"
                            class="category-delete"
                            aria-label="Delete category"
                            @click="onDeleteCategory(category.categoryId)"
                        >
                            ×
                        </button>
                    </li>
                </ul>
                <input
                    id="newCategoryInput"
                    class="new-category"
                    placeholder="New category"
                    :value="categoryDraft"
                    @input="onCategoryDraftInput"
                    @keydown="onCategoryDraftKey"
                />
            </aside>

            <section class="todoapp">
                <header class="header">
                    <h1>todos</h1>
                    <input
                        class="toggle-all"
                        type="checkbox"
                        :checked="allDone"
                        aria-label="Mark all as complete"
                        @change="onToggleAll"
                    />
                    <div class="new-row">
                        <input
                            id="newTodoInput"
                            class="new-todo"
                            placeholder="What needs to be done?"
                            :value="draft"
                            autofocus
                            @input="onDraftInput"
                            @keydown="onDraftKey"
                        />
                        <input
                            id="newTodoDueDate"
                            class="due-date"
                            type="date"
                            :value="draftDueDate"
                            aria-label="Due date"
                            @input="onDraftDueDateInput"
                            @keydown="onDraftKey"
                        />
                    </div>
                </header>

                <section class="main">
                    <ul class="todo-list">
                        <li
                            v-for="todo in visibleTodos"
                            :key="todo.id"
                            :id="todo.id"
                            :class="[
                                {
                                    completed: todo.done,
                                    editing: editingId === todo.id
                                },
                                `due-${dueStatus(todo.dueDate, todo.done)}`
                            ]"
                        >
                            <div class="view" :id="todo.id">
                                <input
                                    class="toggle"
                                    type="checkbox"
                                    :id="`checkbox_${todo.id}`"
                                    :checked="todo.done"
                                    @change="onToggle(todo.id)"
                                />
                                <label
                                    :id="`edit_${todo.id}`"
                                    @dblclick="onEdit(todo.id, todo.description, todo.dueDate)"
                                >
                                    {{ todo.description }}
                                    <span
                                        v-if="todo.dueDate"
                                        class="due-chip"
                                        :class="`due-${dueStatus(todo.dueDate, todo.done)}`"
                                        >{{ dueDayKey(todo.dueDate) }}</span
                                    >
                                </label>
                                <button
                                    class="destroy"
                                    :id="`delete_${todo.id}`"
                                    type="button"
                                    aria-label="Delete"
                                    @click="onDelete(todo.id)"
                                >
                                    ×
                                </button>
                            </div>
                            <div v-if="editingId === todo.id" class="edit-row">
                                <input
                                    class="edit"
                                    :id="`editedTodo_${todo.id}`"
                                    :value="editedDescription"
                                    @input="onEditedInput"
                                    @keydown="onEditedKey($event, todo.id)"
                                />
                                <input
                                    class="due-date"
                                    type="date"
                                    :value="editedDueDate"
                                    aria-label="Due date"
                                    @input="onEditedDueDateInput"
                                    @keydown="onEditedKey($event, todo.id)"
                                />
                            </div>
                        </li>
                    </ul>
                </section>

                <footer class="footer">
                    <span class="todo-count">{{ itemsLeftLabel }}</span>
                    <ul class="filters">
                        <li>
                            <a
                                :class="{ selected: filter === 'all' }"
                                @click.prevent="onFilter('all')"
                                >All</a
                            >
                        </li>
                        <li>
                            <a
                                :class="{ selected: filter === 'open' }"
                                @click.prevent="onFilter('open')"
                                >Active</a
                            >
                        </li>
                        <li>
                            <a
                                :class="{ selected: filter === 'done' }"
                                @click.prevent="onFilter('done')"
                                >Completed</a
                            >
                        </li>
                    </ul>
                    <button class="clear-completed" type="button" @click="onClearDone">
                        Clear completed
                    </button>
                </footer>
            </section>
        </div>

        <p class="info">
            Category <code>{{ categoryName || '…' }}</code> · API via MetaCode todo server
        </p>
    </div>
</template>
