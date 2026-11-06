<script setup lang="ts">
import { storeToRefs } from 'pinia';
import { onMounted, onUnmounted } from 'vue';
import { createAppDeps, routeFromHash, writeHash } from './adapters/deps.js';
import { changeFilter } from './generated/todoClient/commands/changeFilter.js';
import { clearDone } from './generated/todoClient/commands/clearDone.js';
import { deleteTodo } from './generated/todoClient/commands/deleteTodo.js';
import { editTodo } from './generated/todoClient/commands/editTodo.js';
import { editedTodoChanged } from './generated/todoClient/commands/editedTodoChanged.js';
import { editedTodoKeyPressed } from './generated/todoClient/commands/editedTodoKeyPressed.js';
import { init } from './generated/todoClient/commands/init.js';
import { newTodoChanged } from './generated/todoClient/commands/newTodoChanged.js';
import { newTodoKeyPressed } from './generated/todoClient/commands/newTodoKeyPressed.js';
import { toggleAll } from './generated/todoClient/commands/toggleAll.js';
import { toggleTodo } from './generated/todoClient/commands/toggleTodo.js';
import { useTodoStore } from './stores/todoStore.js';

const store = useTodoStore();
const {
    draft,
    visibleTodos,
    itemsLeftLabel,
    filter,
    editingId,
    editedDescription,
    allDone,
    categoryId
} = storeToRefs(store);

const deps = createAppDeps();

async function bootstrap() {
    const route = routeFromHash();
    await init(route.categoryId, route.filter, deps);
}

async function onDraftInput(event: Event) {
    const value = (event.target as HTMLInputElement).value;
    await newTodoChanged(value, deps);
}

function keyCodeOf(event: KeyboardEvent): number {
    if (event.key === 'Enter') return 13;
    if (event.key === 'Escape') return 27;
    return event.keyCode;
}

async function onDraftKey(event: KeyboardEvent) {
    await newTodoKeyPressed(keyCodeOf(event), store.draft, store.categoryId, store.filter, deps);
}

async function onToggle(todoId: string) {
    await toggleTodo(todoId, store.categoryId, store.filter, deps);
}

async function onToggleAll() {
    await toggleAll(store.categoryId, store.filter, deps);
}

async function onDelete(todoId: string) {
    await deleteTodo(todoId, store.categoryId, store.filter, deps);
}

async function onClearDone() {
    await clearDone(store.categoryId, store.filter, deps);
}

async function onFilter(next: 'all' | 'open' | 'done') {
    writeHash(store.categoryId || routeFromHash().categoryId, next);
    await changeFilter(store.categoryId, next, deps);
}

async function onEdit(todoId: string, description: string) {
    await editTodo(todoId, description, deps);
}

async function onEditedInput(event: Event) {
    await editedTodoChanged((event.target as HTMLInputElement).value, deps);
}

async function onEditedKey(event: KeyboardEvent, todoId: string) {
    await editedTodoKeyPressed(
        keyCodeOf(event),
        todoId,
        store.editedDescription,
        store.categoryId,
        store.filter,
        deps
    );
}

function onHashChange() {
    void bootstrap();
}

onMounted(() => {
    void bootstrap();
    window.addEventListener('hashchange', onHashChange);
});

onUnmounted(() => {
    window.removeEventListener('hashchange', onHashChange);
});
</script>

<template>
    <div class="shell">
        <p class="brand">todos</p>
        <p class="lede">
            MetaCode client — Pinia holds state, Vue only renders and fires commands.
        </p>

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
                <input
                    id="newTodoInput"
                    class="new-todo"
                    placeholder="What needs to be done?"
                    :value="draft"
                    autofocus
                    @input="onDraftInput"
                    @keydown="onDraftKey"
                />
            </header>

            <section class="main">
                <ul class="todo-list">
                    <li
                        v-for="todo in visibleTodos"
                        :key="todo.id"
                        :id="todo.id"
                        :class="{ completed: todo.done, editing: editingId === todo.id }"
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
                                @dblclick="onEdit(todo.id, todo.description)"
                            >
                                {{ todo.description }}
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
                        <input
                            v-if="editingId === todo.id"
                            class="edit"
                            :id="`editedTodo_${todo.id}`"
                            :value="editedDescription"
                            @input="onEditedInput"
                            @keydown="onEditedKey($event, todo.id)"
                        />
                    </li>
                </ul>
            </section>

            <footer class="footer">
                <span class="todo-count">{{ itemsLeftLabel }}</span>
                <ul class="filters">
                    <li>
                        <a :class="{ selected: filter === 'all' }" @click.prevent="onFilter('all')"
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

        <p class="info">
            Category <code>{{ categoryId || '…' }}</code> · API via MetaCode todo server
        </p>
    </div>
</template>
