import type { TodoViewFunctions } from '../generated/todos/todoViewFunctions.js';
import type { TodoItem } from '../generated/todos/todosTypes.js';

function visibleTodos(todos: TodoItem[], filter: string): TodoItem[] {
    if (filter === 'open') {
        return todos.filter((todo) => !todo.done);
    }
    if (filter === 'done') {
        return todos.filter((todo) => todo.done);
    }
    return todos;
}

export const todoViewFunctions: TodoViewFunctions = {
    async computeVisibleTodos(bag) {
        bag.visibleTodos = visibleTodos(bag.todos ?? [], bag.filter ?? 'all');
    },

    async computeItemsLeftLabel(bag) {
        const n = (bag.todos ?? []).filter((todo) => !todo.done).length;
        bag.itemsLeftLabel = n === 1 ? '1 item left' : `${n} items left`;
    },

    async computeAllDone(bag) {
        const todos = (bag.todos ?? []).filter((todo) => todo.canMutate);
        bag.allDone = todos.length > 0 && todos.every((todo) => todo.done);
    },

    async computeCanCreateOwn(bag) {
        bag.canCreateOwn = Boolean(bag.loggedIn) && bag.role !== 'admin';
    },

    async computeCanAssignOthers(bag) {
        bag.canAssignOthers = Boolean(bag.loggedIn) && bag.role === 'admin';
    }
};
