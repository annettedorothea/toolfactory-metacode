import type Database from 'better-sqlite3';
import type { TodoEffects } from '../../generated/todo/todoEffects.js';
import type { Todo } from '../../generated/todo/todoTypes.js';

export function createTodoEffects(db: Database.Database): TodoEffects {
    return {
        async addCategory(args) {
            db.prepare(`INSERT INTO categories (category_id) VALUES (?)`).run(args.categoryId);
            return { categoryId: args.categoryId };
        },

        async addTodo(args) {
            db.prepare(
                `INSERT INTO todos (id, description, done, category_id, created_at, updated_at)
                 VALUES (?, ?, ?, ?, ?, NULL)`
            ).run(
                args.todoId,
                args.description,
                args.done ? 1 : 0,
                args.categoryId,
                args.createdDateTime
            );
            const todo: Todo = {
                id: args.todoId,
                description: args.description,
                done: args.done,
                createdDateTime: args.createdDateTime,
                categoryId: args.categoryId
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
                    `SELECT id, description, done, created_at, updated_at, category_id FROM todos WHERE id = ?`
                )
                .get(args.todoId) as {
                id: string;
                description: string;
                done: number;
                created_at: string;
                updated_at: string | null;
                category_id: string;
            };
            return {
                id: row.id,
                description: row.description,
                done: row.done === 1,
                createdDateTime: row.created_at,
                categoryId: row.category_id,
                ...(row.updated_at !== null ? { updatedDateTime: row.updated_at } : {})
            };
        },

        async toggleAll(args) {
            if (args.ids.length === 0) {
                return;
            }
            const marks = args.ids.map(() => '?').join(', ');
            db.prepare(`UPDATE todos SET done = ?, updated_at = ? WHERE id IN (${marks})`).run(
                args.done ? 1 : 0,
                args.updatedDateTime,
                ...args.ids
            );
        },

        async updateTodo(args) {
            db.prepare(`UPDATE todos SET description = ?, updated_at = ? WHERE id = ?`).run(
                args.description,
                args.updatedDateTime,
                args.todoId
            );
        },

        async deleteTodo(args) {
            db.prepare(`DELETE FROM todos WHERE id = ?`).run(args.todoId);
        },

        async clearDone(args) {
            db.prepare(`DELETE FROM todos WHERE done = 1 AND category_id = ?`).run(args.categoryId);
        }
    };
}
