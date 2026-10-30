import Database from 'better-sqlite3';
import type { Journal, JournalRecord, JournalStage } from '../../generated/journal/journal.js';
import type { TodoEffects } from '../../generated/todo/todoEffects.js';
import type { TodoGateways } from '../../generated/todo/todoGateways.js';
import type { TodoLookups } from '../../generated/todo/todoLookups.js';
import { createTodoEffects } from './effects.js';
import { createTodoGateways } from './gateways.js';
import { createTodoLookups } from './lookups.js';

export type TodoSqlite = {
    db: Database.Database;
    lookups: TodoLookups;
    effects: TodoEffects;
    gateways: TodoGateways;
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
            command TEXT NOT NULL,
            version TEXT NOT NULL,
            bag TEXT NOT NULL,
            outcome TEXT,
            error TEXT,
            returns TEXT
        );
    `);

    const lookups = createTodoLookups(db);
    const effects = createTodoEffects(db);
    const gateways = createTodoGateways();

    const journal: Journal = {
        write(record) {
            const error =
                record.error === undefined || record.error === null
                    ? null
                    : record.error instanceof Error
                      ? record.error.message
                      : String(record.error);
            db.prepare(
                `INSERT INTO journal (stage, module, command, version, bag, outcome, error, returns)
                 VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
            ).run(
                record.stage,
                record.module,
                record.command,
                record.version,
                JSON.stringify(record.bag),
                record.outcome ?? null,
                error,
                record.returns === undefined ? null : JSON.stringify(record.returns)
            );
        }
    };

    return { db, lookups, effects, gateways, journal };
}

export function clearProjection(db: Database.Database): void {
    db.exec(`DELETE FROM todos; DELETE FROM categories;`);
}

export function readJournal(db: Database.Database): JournalRecord[] {
    const rows = db
        .prepare(
            `SELECT stage, module, command, version, bag, outcome, error, returns
             FROM journal ORDER BY id`
        )
        .all() as Array<{
        stage: JournalStage;
        module: string;
        command: string;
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
            command: row.command,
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

export function journalStages(db: Database.Database, command: string): JournalStage[] {
    return readJournal(db)
        .filter((r) => r.command === command)
        .map((r) => r.stage);
}
