import Database from 'better-sqlite3';
import type { Journal, JournalRecord, JournalStage } from '../../generated/journal/journal.js';
import type { TodoEffects, TodoViews } from '../../generated/todo/todoPorts.js';
import type { TodoItem } from '../../generated/todo/todoTypes.js';

export type TodoSqlite = {
    db: Database.Database;
    views: TodoViews;
    effects: TodoEffects;
    journal: Journal;
};

export function openTodoDb(path: string = ':memory:'): TodoSqlite {
    const db = new Database(path);
    db.exec(`
        CREATE TABLE categories (
            category_id TEXT PRIMARY KEY,
            description TEXT NOT NULL UNIQUE
        );
        CREATE TABLE todos (
            todo_id TEXT PRIMARY KEY,
            description TEXT NOT NULL,
            done INTEGER NOT NULL,
            category_id TEXT,
            created_at TEXT NOT NULL
        );
        CREATE TABLE journal (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            stage TEXT NOT NULL,
            module TEXT NOT NULL,
            operation TEXT NOT NULL,
            version TEXT NOT NULL,
            bag TEXT NOT NULL,
            outcome TEXT,
            error TEXT,
            returns TEXT
        );
    `);

    const views: TodoViews = {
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

    const effects: TodoEffects = {
        async addTodo(args) {
            db.prepare(
                `INSERT INTO todos (todo_id, description, done, category_id, created_at)
                 VALUES (?, ?, ?, ?, ?)`
            ).run(
                args.todoId,
                args.description,
                args.done ? 1 : 0,
                args.categoryId ?? null,
                args.createdAt
            );
            return {
                todoId: args.todoId,
                description: args.description,
                done: args.done,
                createdAt: args.createdAt,
                ...(args.categoryId !== undefined ? { categoryId: args.categoryId } : {})
            };
        },
        async addCategory(args) {
            db.prepare(`INSERT INTO categories (category_id, description) VALUES (?, ?)`).run(
                args.categoryId,
                args.description
            );
            return { categoryId: args.categoryId, description: args.description };
        }
    };

    const journal: Journal = {
        write(record) {
            const error =
                record.error === undefined || record.error === null
                    ? null
                    : record.error instanceof Error
                      ? record.error.message
                      : String(record.error);
            db.prepare(
                `INSERT INTO journal (stage, module, operation, version, bag, outcome, error, returns)
                 VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
            ).run(
                record.stage,
                record.module,
                record.operation,
                record.version,
                JSON.stringify(record.bag),
                record.outcome ?? null,
                error,
                record.returns === undefined ? null : JSON.stringify(record.returns)
            );
        }
    };

    return { db, views, effects, journal };
}

export function clearProjection(db: Database.Database): void {
    db.exec(`DELETE FROM todos; DELETE FROM categories;`);
}

export function readJournal(db: Database.Database): JournalRecord[] {
    const rows = db
        .prepare(
            `SELECT stage, module, operation, version, bag, outcome, error, returns
             FROM journal ORDER BY id`
        )
        .all() as Array<{
        stage: JournalStage;
        module: string;
        operation: string;
        version: string;
        bag: string;
        outcome: string | null;
        error: string | null;
        returns: string | null;
    }>;
    return rows.map((row) => {
        const record: JournalRecord = {
            stage: row.stage,
            module: row.module,
            operation: row.operation,
            version: row.version,
            bag: JSON.parse(row.bag) as object
        };
        if (row.outcome !== null) {
            record.outcome = row.outcome;
        }
        if (row.error !== null) {
            record.error = row.error;
        }
        if (row.returns !== null) {
            record.returns = JSON.parse(row.returns) as object;
        }
        return record;
    });
}

export function journalStages(db: Database.Database, operation: string): JournalStage[] {
    return readJournal(db)
        .filter((r) => r.operation === operation)
        .map((r) => r.stage);
}
