<script setup lang="ts">
import { storeToRefs } from 'pinia';
import { onMounted, onUnmounted } from 'vue';
import { createAppDeps, routeFromPath } from './adapters/deps.js';
import { useTodoStore } from './stores/todoStore.js';

const store = useTodoStore();
const {
    draft,
    draftDueDate,
    draftAssignee,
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
    userNames,
    editingCategoryId,
    editedCategoryName,
    appLoading
} = storeToRefs(store);

const deps = createAppDeps();
const { commons, categories: categoryApi, todos: todoApi } = deps.modules;
const simulation = import.meta.env.VITE_METACODE_SIMULATION === '1';
const devExecute = import.meta.env.VITE_TODO_FE_DEV_EXECUTE === '1';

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

function createdLabel(createdDateTime: string): string {
    return createdDateTime.length >= 10 ? createdDateTime.slice(0, 10) : createdDateTime;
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
    await commons.init({ categoryName: route.categoryName, filter: route.filter });
}

async function onDraftInput(event: Event) {
    await todoApi.newTodoChanged({ value: (event.target as HTMLInputElement).value });
}

async function onDraftDueDateInput(event: Event) {
    await todoApi.newTodoDueDateChanged({ value: (event.target as HTMLInputElement).value });
}

async function onDraftAssigneeInput(event: Event) {
    await todoApi.newTodoAssigneeChanged({ value: (event.target as HTMLInputElement).value });
}

function keyCodeOf(event: KeyboardEvent): number {
    if (event.key === 'Enter') return 13;
    if (event.key === 'Escape') return 27;
    return event.keyCode;
}

async function onDraftKey(event: KeyboardEvent) {
    await todoApi.newTodoKeyPressed({
        keyCode: keyCodeOf(event),
        description: store.draft,
        dueDate: store.draftDueDate,
        assignee: store.draftAssignee,
        categoryId: store.categoryId,
        categoryName: store.categoryName,
        filter: store.filter
    });
}

async function onToggle(todoId: string) {
    await todoApi.toggleTodo({
        todoId,
        categoryId: store.categoryId,
        categoryName: store.categoryName,
        filter: store.filter
    });
}

async function onToggleAll() {
    await todoApi.toggleAll({
        categoryId: store.categoryId,
        categoryName: store.categoryName,
        filter: store.filter
    });
}

async function onDelete(todoId: string) {
    await todoApi.deleteTodo({
        todoId,
        categoryId: store.categoryId,
        categoryName: store.categoryName,
        filter: store.filter
    });
}

async function onClearDone() {
    await todoApi.clearDone({
        categoryId: store.categoryId,
        categoryName: store.categoryName,
        filter: store.filter
    });
}

async function onFilter(next: 'all' | 'open' | 'done') {
    await commons.changeFilter({
        categoryId: store.categoryId,
        categoryName: store.categoryName,
        filter: next
    });
}

async function onEdit(todoId: string, description: string, dueDate?: string) {
    await todoApi.editTodo({ todoId, description, dueDate: dueDate ?? '' });
}

async function onEditedInput(event: Event) {
    await todoApi.editedTodoChanged({ description: (event.target as HTMLInputElement).value });
}

async function onEditedDueDateInput(event: Event) {
    await todoApi.editedTodoDueDateChanged({ dueDate: (event.target as HTMLInputElement).value });
}

async function onEditedKey(event: KeyboardEvent, todoId: string) {
    await todoApi.editedTodoKeyPressed({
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
    await commons.selectCategory({
        categoryId: nextId,
        categoryName: nextName,
        filter: store.filter
    });
}

async function onCategoryDraftInput(event: Event) {
    await categoryApi.newCategoryChanged({ value: (event.target as HTMLInputElement).value });
}

async function onCategoryDraftKey(event: KeyboardEvent) {
    await categoryApi.newCategoryKeyPressed({
        keyCode: keyCodeOf(event),
        name: store.categoryDraft,
        filter: store.filter
    });
}

async function onEditCategory(id: string, name: string) {
    await categoryApi.editCategory({ categoryId: id, name });
}

async function onEditedCategoryInput(event: Event) {
    await categoryApi.editedCategoryChanged({ name: (event.target as HTMLInputElement).value });
}

async function onEditedCategoryKey(event: KeyboardEvent, id: string) {
    await categoryApi.editedCategoryKeyPressed({
        keyCode: keyCodeOf(event),
        targetCategoryId: id,
        name: store.editedCategoryName,
        activeCategoryId: store.categoryId,
        filter: store.filter
    });
}

async function onDeleteCategory(id: string) {
    await categoryApi.removeCategory({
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
            <span class="client-badge">vue</span>
            <span v-if="devExecute" class="mode-badge">dev</span>
            <span v-if="simulation" class="mode-badge">simulation</span>
            <span v-if="appLoading" class="loading-badge">Loading…</span>
        </p>
        <p v-if="devExecute || simulation" class="mode-hint">
            <template v-if="devExecute">
                <strong>dev</strong> — Vite <code>/dev/execute</code> bridge for MCP
                <code>todomcp-vue-dev</code>
                <template v-if="simulation">; </template>
            </template>
            <template v-if="simulation">
                <strong>simulation</strong> — gateway stubs in tool args; MCP
                <code>todomcp-vue-sim</code>
            </template>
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
                            id="newTodoAssignee"
                            class="assignee"
                            list="assigneeSuggestions"
                            placeholder="Assignee"
                            :value="draftAssignee"
                            aria-label="Assignee"
                            @input="onDraftAssigneeInput"
                            @keydown="onDraftKey"
                        />
                        <datalist id="assigneeSuggestions">
                            <option v-for="name in userNames" :key="name" :value="name" />
                        </datalist>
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
                                    <span class="created-meta">{{
                                        createdLabel(todo.createdDateTime)
                                    }}</span>
                                    <span v-if="todo.assignee" class="assignee-chip">{{
                                        todo.assignee
                                    }}</span>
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
