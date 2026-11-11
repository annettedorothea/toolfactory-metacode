<script setup lang="ts">
import { storeToRefs } from 'pinia';
import { onMounted, onUnmounted } from 'vue';
import { createAppDeps, routeFromPath } from './adapters/deps.js';
import { changeFilter } from './generated/todoClient/commands/changeFilter.js';
import { clearDone } from './generated/todoClient/commands/clearDone.js';
import { deleteTodo } from './generated/todoClient/commands/deleteTodo.js';
import { editCategory } from './generated/todoClient/commands/editCategory.js';
import { editTodo } from './generated/todoClient/commands/editTodo.js';
import { editedCategoryChanged } from './generated/todoClient/commands/editedCategoryChanged.js';
import { editedCategoryKeyPressed } from './generated/todoClient/commands/editedCategoryKeyPressed.js';
import { editedTodoChanged } from './generated/todoClient/commands/editedTodoChanged.js';
import { editedTodoDueDateChanged } from './generated/todoClient/commands/editedTodoDueDateChanged.js';
import { editedTodoKeyPressed } from './generated/todoClient/commands/editedTodoKeyPressed.js';
import { init } from './generated/todoClient/commands/init.js';
import { newCategoryChanged } from './generated/todoClient/commands/newCategoryChanged.js';
import { newCategoryKeyPressed } from './generated/todoClient/commands/newCategoryKeyPressed.js';
import { newTodoChanged } from './generated/todoClient/commands/newTodoChanged.js';
import { newTodoDueDateChanged } from './generated/todoClient/commands/newTodoDueDateChanged.js';
import { newTodoKeyPressed } from './generated/todoClient/commands/newTodoKeyPressed.js';
import { removeCategory } from './generated/todoClient/commands/removeCategory.js';
import { selectCategory } from './generated/todoClient/commands/selectCategory.js';
import { toggleAll } from './generated/todoClient/commands/toggleAll.js';
import { toggleTodo } from './generated/todoClient/commands/toggleTodo.js';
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
    editedCategoryName
} = storeToRefs(store);

const deps = createAppDeps();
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
    await init(route.categoryName, route.filter, deps);
}

async function onDraftInput(event: Event) {
    await newTodoChanged((event.target as HTMLInputElement).value, deps);
}

async function onDraftDueDateInput(event: Event) {
    await newTodoDueDateChanged((event.target as HTMLInputElement).value, deps);
}

function keyCodeOf(event: KeyboardEvent): number {
    if (event.key === 'Enter') return 13;
    if (event.key === 'Escape') return 27;
    return event.keyCode;
}

async function onDraftKey(event: KeyboardEvent) {
    await newTodoKeyPressed(
        keyCodeOf(event),
        store.draft,
        store.draftDueDate,
        store.categoryId,
        store.categoryName,
        store.filter,
        deps
    );
}

async function onToggle(todoId: string) {
    await toggleTodo(todoId, store.categoryId, store.categoryName, store.filter, deps);
}

async function onToggleAll() {
    await toggleAll(store.categoryId, store.categoryName, store.filter, deps);
}

async function onDelete(todoId: string) {
    await deleteTodo(todoId, store.categoryId, store.categoryName, store.filter, deps);
}

async function onClearDone() {
    await clearDone(store.categoryId, store.categoryName, store.filter, deps);
}

async function onFilter(next: 'all' | 'open' | 'done') {
    await changeFilter(store.categoryId, store.categoryName, next, deps);
}

async function onEdit(todoId: string, description: string, dueDate?: string) {
    await editTodo(todoId, description, dueDate ?? '', deps);
}

async function onEditedInput(event: Event) {
    await editedTodoChanged((event.target as HTMLInputElement).value, deps);
}

async function onEditedDueDateInput(event: Event) {
    await editedTodoDueDateChanged((event.target as HTMLInputElement).value, deps);
}

async function onEditedKey(event: KeyboardEvent, todoId: string) {
    await editedTodoKeyPressed(
        keyCodeOf(event),
        todoId,
        store.editedDescription,
        store.editedDueDate,
        store.categoryId,
        store.categoryName,
        store.filter,
        deps
    );
}

async function onSelectCategory(nextId: string, nextName: string) {
    await selectCategory(nextId, nextName, store.filter, deps);
}

async function onCategoryDraftInput(event: Event) {
    await newCategoryChanged((event.target as HTMLInputElement).value, deps);
}

async function onCategoryDraftKey(event: KeyboardEvent) {
    await newCategoryKeyPressed(keyCodeOf(event), store.categoryDraft, store.filter, deps);
}

async function onEditCategory(id: string, name: string) {
    await editCategory(id, name, deps);
}

async function onEditedCategoryInput(event: Event) {
    await editedCategoryChanged((event.target as HTMLInputElement).value, deps);
}

async function onEditedCategoryKey(event: KeyboardEvent, id: string) {
    await editedCategoryKeyPressed(
        keyCodeOf(event),
        id,
        store.editedCategoryName,
        store.categoryId,
        store.filter,
        deps
    );
}

async function onDeleteCategory(id: string) {
    await removeCategory(id, store.categoryId, store.filter, deps);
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
    <div class="shell">
        <p class="brand">
            todos
            <span v-if="simulation" class="mode-badge">simulation</span>
        </p>
        <p class="lede">
            MetaCode client — Pinia holds state, Vue only renders and fires commands.
        </p>

        <div class="layout">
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
