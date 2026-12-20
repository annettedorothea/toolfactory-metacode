import { invalid } from '../generated/utils/domainError.js';
import type { GetAllTodosFunctions } from '../generated/todo/getAllTodosFunctions.js';
import type { TodoItem } from '../generated/todo/todoTypes.js';
import { requireText } from './requiredText.js';

function dayKey(value: string): string {
    return value.length >= 10 ? value.slice(0, 10) : value;
}

export function computeDueStatus(
    dueDate: string | undefined,
    done: boolean,
    timestamp: string
): string {
    if (!dueDate || done) {
        return 'none';
    }
    const due = dayKey(dueDate);
    const today = dayKey(timestamp);
    if (due < today) {
        return 'overdue';
    }
    if (due === today) {
        return 'today';
    }
    return 'upcoming';
}

function withDueStatus(item: TodoItem, timestamp: string): TodoItem {
    return {
        ...item,
        dueStatus: computeDueStatus(item.dueDate, item.done, timestamp)
    };
}

export const getAllTodosFunctions: GetAllTodosFunctions = {
    async ensureCategoryPresent(bag) {
        requireText(bag, bag.categoryId, 'categoryId');
        if (!bag.categoryExists) {
            invalid(bag, `category ${bag.categoryId} does not exist.`);
        }
    },
    async computeTodoList(bag) {
        bag.todoList = (bag.items ?? []).map((item) => withDueStatus(item, bag.timestamp));
    }
};
