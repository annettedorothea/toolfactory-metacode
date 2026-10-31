import Database from 'better-sqlite3';
import type { Journal, JournalRecord, JournalStage } from '../../generated/journal/journal.js';
import type { TodoEffects } from '../../generated/todo/todoEffects.js';
import type { TodoGateways } from '../../generated/todo/todoGateways.js';
import type { TodoLookups } from '../../generated/todo/todoLookups.js';
import type { Runtime } from '../../generated/utils/runtime.js';
import type { Transaction } from '../../generated/utils/transaction.js';
import { createNodeRuntime } from '../runtime.js';
import { createTodoEffects } from './effects.js';
import { createTodoGateways } from './gateways.js';
import { createTodoLookups } from './lookups.js';

export type TodoSqlite = Runtime & {
    db: Database.Database;
    lookups: TodoLookups;
    effects: TodoEffects;
    gateways: TodoGateways;
    journal: Journal;
    transaction: Transaction;
};

const schema = `
    CREATE TABLE IF NOT EXISTS categories (
        category_id TEXT PRIMARY KEY
    );
    CREATE TABLE IF NOT EXISTS todos (
        id TEXT PRIMARY KEY,
        description TEXT NOT NULL,
        done INTEGER NOT NULL,
        category_id TEXT NOT NULL,
        created_at TEXT NOT NULL,
        updated_at TEXT,
        FOREIGN KEY (category_id) REFERENCES categories(category_id)
    );
    CREATE TABLE IF NOT EXISTS journal (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        stage TEXT NOT NULL,
        module TEXT NOT NULL,
        command TEXT,
        query TEXT,
        bag_version TEXT NOT NULL,
        app_version TEXT NOT NULL,
        bag TEXT NOT NULL,
        outcome TEXT,
        error TEXT
    );
    INSERT OR IGNORE INTO categories (category_id) VALUES ('defaultCategory');
`;

type JournalRow = {
    stage: string;
    module: string;
    command: string | null;
    query: string | null;
    bagVersion: string;
    appVersion: string;
    bagJson: string;
    outcome: string | null;
    error: string | null;
};

export function openTodoDb(path: string = ':memory:'): TodoSqlite {
    const db = new Database(path);
    db.exec(schema);

    const lookups = createTodoLookups(db);
    const effects = createTodoEffects(db);
    const gateways = createTodoGateways();

    let inTransaction = false;
    const pendingJournal: JournalRow[] = [];

    const insertJournal = db.prepare(
        `INSERT INTO journal (stage, module, command, query, bag_version, app_version, bag, outcome, error)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`
    );

    const flushJournal = () => {
        for (const row of pendingJournal) {
            insertJournal.run(
                row.stage,
                row.module,
                row.command,
                row.query,
                row.bagVersion,
                row.appVersion,
                row.bagJson,
                row.outcome,
                row.error
            );
        }
        pendingJournal.length = 0;
    };

    const journal: Journal = {
        write(record) {
            const error =
                record.error === undefined || record.error === null
                    ? null
                    : record.error instanceof Error
                      ? record.error.message
                      : String(record.error);
            const row: JournalRow = {
                stage: record.stage,
                module: record.module,
                command: record.command ?? null,
                query: record.query ?? null,
                bagVersion: record.bagVersion,
                appVersion: record.appVersion,
                bagJson: JSON.stringify(record.bag),
                outcome: record.outcome ?? null,
                error
            };
            if (inTransaction) {
                pendingJournal.push(row);
            } else {
                insertJournal.run(
                    row.stage,
                    row.module,
                    row.command,
                    row.query,
                    row.bagVersion,
                    row.appVersion,
                    row.bagJson,
                    row.outcome,
                    row.error
                );
            }
        }
    };

    const transaction: Transaction = {
        begin() {
            db.exec('BEGIN');
            inTransaction = true;
        },
        commit() {
            db.exec('COMMIT');
            inTransaction = false;
            flushJournal();
        },
        rollback() {
            db.exec('ROLLBACK');
            inTransaction = false;
            flushJournal();
        }
    };

    return { db, lookups, effects, gateways, journal, transaction, ...createNodeRuntime() };
}

export function clearProjection(db: Database.Database): void {
    db.exec(`DELETE FROM todos; DELETE FROM categories;`);
    db.prepare(`INSERT INTO categories (category_id) VALUES ('defaultCategory')`).run();
}

export function readJournal(db: Database.Database): JournalRecord[] {
    const rows = db
        .prepare(
            `SELECT stage, module, command, query, bag_version, app_version, bag, outcome, error
             FROM journal ORDER BY id`
        )
        .all() as Array<{
        stage: JournalStage;
        module: string;
        command: string | null;
        query: string | null;
        bag_version: string;
        app_version: string;
        bag: string;
        outcome: string | null;
        error: string | null;
    }>;
    return rows.map((row) => {
        const record: JournalRecord = {
            stage: row.stage,
            module: row.module,
            bagVersion: row.bag_version,
            appVersion: row.app_version,
            bag: JSON.parse(row.bag) as object
        };
        if (row.command !== null) {
            record.command = row.command;
        }
        if (row.query !== null) {
            record.query = row.query;
        }
        if (row.outcome !== null) {
            record.outcome = row.outcome;
        }
        if (row.error !== null) {
            record.error = row.error;
        }
        return record;
    });
}

export function journalStages(db: Database.Database, command: string): JournalStage[] {
    return readJournal(db)
        .filter((r) => r.command === command)
        .map((r) => r.stage);
}
