import type Database from 'better-sqlite3';
import type { TodoLookups } from '../../generated/todo/todoLookups.js';
import type { Todo, TodoItem } from '../../generated/todo/todoTypes.js';

type TodoRow = {
    id: string;
    description: string;
    done: number;
    created_at: string;
    updated_at: string | null;
    category_id: string;
};

function toTodo(row: TodoRow): Todo {
    return {
        id: row.id,
        description: row.description,
        done: row.done === 1,
        createdDateTime: row.created_at,
        categoryId: row.category_id,
        ...(row.updated_at !== null ? { updatedDateTime: row.updated_at } : {})
    };
}

export function createTodoLookups(db: Database.Database): TodoLookups {
    return {
        async hasCategory(categoryId) {
            const row = db
                .prepare(`SELECT 1 AS ok FROM categories WHERE category_id = ?`)
                .get(categoryId) as { ok: number } | undefined;
            return row !== undefined;
        },

        async hasTodo(todoId) {
            const row = db.prepare(`SELECT 1 AS ok FROM todos WHERE id = ?`).get(todoId) as
                { ok: number } | undefined;
            return row !== undefined;
        },

        async isDone(todoId) {
            const row = db.prepare(`SELECT done FROM todos WHERE id = ?`).get(todoId) as
                { done: number } | undefined;
            return row?.done === 1;
        },

        async todosByCategory(categoryId) {
            const rows = db
                .prepare(
                    `SELECT id, description, done, created_at, updated_at, category_id
                     FROM todos WHERE category_id = ? ORDER BY created_at`
                )
                .all(categoryId) as TodoRow[];
            return rows.map(toTodo);
        },

        async itemsByCategory(categoryId) {
            const rows = db
                .prepare(
                    `SELECT id, description, done
                     FROM todos WHERE category_id = ? ORDER BY created_at`
                )
                .all(categoryId) as Array<{ id: string; description: string; done: number }>;
            return rows.map((row): TodoItem => ({
                id: row.id,
                description: row.description,
                done: row.done === 1
            }));
        }
    };
}
