import type Database from 'better-sqlite3';
import type { TodoLookups } from '../../generated/todo/todoLookups.js';
import type { Category, Todo, TodoItem } from '../../generated/todo/todoTypes.js';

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

function toTodoItem(row: {
    id: string;
    description: string;
    done: number;
    created_at: string;
    due_date: string | null;
    assignee: string | null;
}): TodoItem {
    return {
        id: row.id,
        description: row.description,
        done: row.done === 1,
        createdDateTime: row.created_at,
        dueStatus: 'none',
        ...(row.due_date !== null ? { dueDate: row.due_date } : {}),
        ...(row.assignee !== null ? { assignee: row.assignee } : {})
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

        async hasCategoryName(name) {
            const row = db.prepare(`SELECT 1 AS ok FROM categories WHERE name = ?`).get(name) as
                { ok: number } | undefined;
            return row !== undefined;
        },

        async categoryByName(name) {
            const row = db
                .prepare(`SELECT category_id, name FROM categories WHERE name = ?`)
                .get(name) as { category_id: string; name: string } | undefined;
            if (!row) {
                return { found: false };
            }
            return {
                found: true,
                category: { categoryId: row.category_id, name: row.name }
            };
        },

        async allCategories() {
            const rows = db
                .prepare(`SELECT category_id, name FROM categories ORDER BY name`)
                .all() as Array<{ category_id: string; name: string }>;
            return rows.map((row): Category => ({ categoryId: row.category_id, name: row.name }));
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

        async todoById(todoId) {
            const row = db
                .prepare(
                    `SELECT id, description, done, created_at, updated_at, due_date, assignee, category_id
                     FROM todos WHERE id = ?`
                )
                .get(todoId) as TodoRow | undefined;
            if (!row) {
                return { found: false };
            }
            return { found: true, todo: toTodo(row) };
        },

        async todosByCategory(categoryId) {
            const rows = db
                .prepare(
                    `SELECT id, description, done, created_at, updated_at, due_date, assignee, category_id
                     FROM todos WHERE category_id = ?
                     ORDER BY due_date IS NULL, due_date`
                )
                .all(categoryId) as TodoRow[];
            return rows.map(toTodo);
        },

        async itemsByCategory(categoryId) {
            const rows = db
                .prepare(
                    `SELECT id, description, done, created_at, due_date, assignee
                     FROM todos WHERE category_id = ?
                     ORDER BY due_date IS NULL, due_date`
                )
                .all(categoryId) as Array<{
                id: string;
                description: string;
                done: number;
                created_at: string;
                due_date: string | null;
                assignee: string | null;
            }>;
            return rows.map(toTodoItem);
        }
    };
}
