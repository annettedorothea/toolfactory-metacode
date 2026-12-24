import type Database from 'better-sqlite3';
import type { TodoEffects } from '../../generated/todo/todoEffects.js';
import type { Category, Todo } from '../../generated/todo/todoTypes.js';

export type TodoNotification = {
    description: string;
};

const notifications: TodoNotification[] = [];

export function drainTodoNotifications(): TodoNotification[] {
    return notifications.splice(0, notifications.length);
}

type TodoRow = {
    id: string;
    description: string;
    done: number;
    created_at: string;
    updated_at: string | null;
    due_date: string | null;
    assignee: string | null;
    category_id: string;
};

function toTodo(row: TodoRow): Todo {
    return {
        id: row.id,
        description: row.description,
        done: row.done === 1,
        createdDateTime: row.created_at,
        categoryId: row.category_id,
        ...(row.updated_at !== null ? { updatedDateTime: row.updated_at } : {}),
        ...(row.due_date !== null ? { dueDate: row.due_date } : {}),
        ...(row.assignee !== null ? { assignee: row.assignee } : {})
    };
}

export function createTodoEffects(db: Database.Database): TodoEffects {
    return {
        async addCategory(args) {
            db.prepare(`INSERT INTO categories (category_id, name) VALUES (?, ?)`).run(
                args.id,
                args.name
            );
            return { categoryId: args.id, name: args.name };
        },

        async updateCategory(args) {
            db.prepare(`UPDATE categories SET name = ? WHERE category_id = ?`).run(
                args.name,
                args.categoryId
            );
            const category: Category = { categoryId: args.categoryId, name: args.name };
            return category;
        },

        async deleteCategory(args) {
            db.prepare(`DELETE FROM todos WHERE category_id = ?`).run(args.categoryId);
            db.prepare(`DELETE FROM categories WHERE category_id = ?`).run(args.categoryId);
        },

        async addTodo(args) {
            db.prepare(
                `INSERT INTO todos (id, description, done, category_id, created_at, updated_at, due_date, assignee)
                 VALUES (?, ?, ?, ?, ?, NULL, ?, ?)`
            ).run(
                args.id,
                args.description,
                args.done ? 1 : 0,
                args.categoryId,
                args.createdDateTime,
                args.dueDate ?? null,
                args.assignee ?? null
            );
            const todo: Todo = {
                id: args.id,
                description: args.description,
                done: args.done,
                createdDateTime: args.createdDateTime,
                categoryId: args.categoryId,
                ...(args.dueDate !== undefined ? { dueDate: args.dueDate } : {}),
                ...(args.assignee !== undefined ? { assignee: args.assignee } : {})
            };
            return todo;
        },

        async toggleTodo(args) {
            db.prepare(`UPDATE todos SET done = ?, updated_at = ? WHERE id = ?`).run(
                args.done ? 1 : 0,
                args.updatedDateTime,
                args.todoId
            );
            const row = db
                .prepare(
                    `SELECT id, description, done, created_at, updated_at, due_date, assignee, category_id
                     FROM todos WHERE id = ?`
                )
                .get(args.todoId) as TodoRow;
            return toTodo(row);
        },

        async completeOpenInCategory(args) {
            if (args.assignee.length > 0) {
                db.prepare(
                    `UPDATE todos SET done = 1, updated_at = ? WHERE category_id = ? AND done = 0 AND assignee = ?`
                ).run(args.updatedDateTime, args.categoryId, args.assignee);
                return;
            }
            db.prepare(
                `UPDATE todos SET done = 1, updated_at = ? WHERE category_id = ? AND done = 0`
            ).run(args.updatedDateTime, args.categoryId);
        },

        async reopenAllInCategory(args) {
            if (args.assignee.length > 0) {
                db.prepare(
                    `UPDATE todos SET done = 0, updated_at = ? WHERE category_id = ? AND assignee = ?`
                ).run(args.updatedDateTime, args.categoryId, args.assignee);
                return;
            }
            db.prepare(`UPDATE todos SET done = 0, updated_at = ? WHERE category_id = ?`).run(
                args.updatedDateTime,
                args.categoryId
            );
        },

        async updateTodo(args) {
            if (args.dueDate === undefined) {
                db.prepare(`UPDATE todos SET description = ?, updated_at = ? WHERE id = ?`).run(
                    args.description,
                    args.updatedDateTime,
                    args.todoId
                );
                return;
            }
            db.prepare(
                `UPDATE todos SET description = ?, due_date = ?, updated_at = ? WHERE id = ?`
            ).run(
                args.description,
                args.dueDate.length > 0 ? args.dueDate : null,
                args.updatedDateTime,
                args.todoId
            );
        },

        async deleteTodo(args) {
            db.prepare(`DELETE FROM todos WHERE id = ?`).run(args.todoId);
        },

        async clearDone(args) {
            if (args.assignee.length > 0) {
                db.prepare(
                    `DELETE FROM todos WHERE done = 1 AND category_id = ? AND assignee = ?`
                ).run(args.categoryId, args.assignee);
                return;
            }
            db.prepare(`DELETE FROM todos WHERE done = 1 AND category_id = ?`).run(args.categoryId);
        },

        async recordTodoCreatedNotification(args) {
            console.log('recordTodoCreatedNotification', args);
            notifications.push({ description: args.description });
        }
    };
}
