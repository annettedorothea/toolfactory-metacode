import type Database from 'better-sqlite3';
import type { TodoLookups } from '../../generated/todo/todoLookups.js';
import type { TodoItem } from '../../generated/todo/todoTypes.js';

export function createTodoLookups(db: Database.Database): TodoLookups {
    return {
        async byCategory(categoryId) {
            const rows =
                categoryId === undefined
                    ? (db
                          .prepare(
                              `SELECT todo_id, description, done, category_id, created_at
                               FROM todos WHERE category_id IS NULL`
                          )
                          .all() as Array<{
                          todo_id: string;
                          description: string;
                          done: number;
                          category_id: string | null;
                          created_at: string;
                      }>)
                    : (db
                          .prepare(
                              `SELECT todo_id, description, done, category_id, created_at
                               FROM todos WHERE category_id = ?`
                          )
                          .all(categoryId) as Array<{
                          todo_id: string;
                          description: string;
                          done: number;
                          category_id: string | null;
                          created_at: string;
                      }>);
            return rows.map((row): TodoItem => ({
                todoId: row.todo_id,
                description: row.description,
                done: row.done === 1,
                createdAt: row.created_at,
                ...(row.category_id !== null ? { categoryId: row.category_id } : {})
            }));
        },
        async hasCategory(categoryId) {
            const row = db
                .prepare(`SELECT 1 AS ok FROM categories WHERE category_id = ?`)
                .get(categoryId) as { ok: number } | undefined;
            return row !== undefined;
        },
        async hasCategoryDescription(description) {
            const row = db
                .prepare(`SELECT 1 AS ok FROM categories WHERE description = ?`)
                .get(description) as { ok: number } | undefined;
            return row !== undefined;
        }
    };
}
