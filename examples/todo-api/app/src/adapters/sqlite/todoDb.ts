import { AsyncLocalStorage } from 'node:async_hooks';
import { randomUUID } from 'node:crypto';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import Database from 'better-sqlite3';
import type { Journal, JournalRecord, JournalStage } from '../../generated/journal/journal.js';
import type { TodoEffects } from '../../generated/todo/todoEffects.js';
import type { TodoGateways } from '../../generated/todo/todoGateways.js';
import type { TodoLookups } from '../../generated/todo/todoLookups.js';
import type { Runtime } from '../../generated/utils/runtime.js';
import type { Spawn } from '../../generated/utils/spawn.js';
import type { Transaction } from '../../generated/utils/transaction.js';
import { createNodeRuntime } from '../runtime.js';
import { createTodoEffects } from './effects.js';
import { createPassthroughTodoGateways, createTodoGateways } from './gateways.js';
import { createTodoLookups } from './lookups.js';

export type TodoSqlite = Runtime & {
    db: Database.Database;
    lookups: TodoLookups;
    effects: TodoEffects;
    gateways: TodoGateways;
    journal: Journal;
    transaction: Transaction;
    spawn: Spawn;
};

export type OpenTodoDbOptions = {
    gateways?: TodoGateways;
};

export const DEFAULT_CATEGORY_ID = '00000000-0000-4000-8000-000000000001';
export const DEFAULT_CATEGORY_NAME = 'defaultCategory';

const schema = `
    CREATE TABLE IF NOT EXISTS categories (
        category_id TEXT PRIMARY KEY,
        name TEXT NOT NULL UNIQUE
    );
    CREATE TABLE IF NOT EXISTS todos (
        id TEXT PRIMARY KEY,
        description TEXT NOT NULL,
        done INTEGER NOT NULL,
        category_id TEXT NOT NULL,
        created_at TEXT NOT NULL,
        updated_at TEXT,
        due_date TEXT,
        assignee TEXT,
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
        simulation INTEGER NOT NULL DEFAULT 0,
        dev_execute INTEGER NOT NULL DEFAULT 0,
        bag TEXT NOT NULL,
        outcome TEXT,
        error TEXT
    );
    INSERT OR IGNORE INTO categories (category_id, name)
    VALUES ('${DEFAULT_CATEGORY_ID}', '${DEFAULT_CATEGORY_NAME}');
`;

function openConnections(dbPath: string): {
    domain: Database.Database;
    journalDb: Database.Database;
} {
    if (dbPath === ':memory:') {
        const shared = join(tmpdir(), `metacode-todo-${randomUUID()}.sqlite`);
        return { domain: new Database(shared), journalDb: new Database(shared) };
    }
    const domain = new Database(dbPath);
    domain.pragma('journal_mode = WAL');
    const journalDb = new Database(dbPath);
    return { domain, journalDb };
}

function columnNames(db: Database.Database, table: string): Set<string> {
    const rows = db.prepare(`PRAGMA table_info(${table})`).all() as Array<{ name: string }>;
    return new Set(rows.map((row) => row.name));
}

function migrateSchema(db: Database.Database): void {
    const categoryCols = columnNames(db, 'categories');
    if (categoryCols.size > 0 && !categoryCols.has('name')) {
        db.exec(`ALTER TABLE categories ADD COLUMN name TEXT`);
        db.exec(`UPDATE categories SET name = category_id WHERE name IS NULL OR name = ''`);
        db.exec(`CREATE UNIQUE INDEX IF NOT EXISTS categories_name_uq ON categories(name)`);
    }

    const todoCols = columnNames(db, 'todos');
    if (todoCols.size > 0 && !todoCols.has('due_date')) {
        db.exec(`ALTER TABLE todos ADD COLUMN due_date TEXT`);
    }
    if (todoCols.size > 0 && !todoCols.has('assignee')) {
        db.exec(`ALTER TABLE todos ADD COLUMN assignee TEXT`);
    }

    const journalCols = columnNames(db, 'journal');
    if (journalCols.size > 0 && !journalCols.has('simulation')) {
        db.exec(`ALTER TABLE journal ADD COLUMN simulation INTEGER NOT NULL DEFAULT 0`);
    }
    if (journalCols.size > 0 && !journalCols.has('dev_execute')) {
        db.exec(`ALTER TABLE journal ADD COLUMN dev_execute INTEGER NOT NULL DEFAULT 0`);
    }
}

export function openTestTodoDb(): TodoSqlite {
    return openTodoDb(':memory:', { gateways: createPassthroughTodoGateways() });
}

export function openTodoDb(path: string = ':memory:', options?: OpenTodoDbOptions): TodoSqlite {
    const { domain: db, journalDb } = openConnections(path);
    db.exec(schema);
    migrateSchema(db);

    const lookups = createTodoLookups(db);
    const effects = createTodoEffects(db);
    const gateways = options?.gateways ?? createTodoGateways();

    const insertJournal = journalDb.prepare(
        `INSERT INTO journal (stage, module, command, query, bag_version, app_version, simulation, dev_execute, bag, outcome, error)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    );

    type PendingJournal = {
        stage: JournalStage;
        module: string;
        command: string | null;
        query: string | null;
        bagVersion: string;
        appVersion: string;
        simulation: number;
        devExecute: number;
        bagJson: string;
        outcome: string | null;
        error: string | null;
    };

    const pendingJournal: PendingJournal[] = [];
    // Marks the current call chain as inside a domain transaction, so a nested `call`
    // joins it while a concurrent command waits for its own.
    const txContext = new AsyncLocalStorage<true>();
    // shortcut: serializes all domain transactions per adapter, move to per-connection isolation if throughput matters.
    let txLock: Promise<void> = Promise.resolve();
    let inDomainTx = false;
    const spawnQueue: Array<() => void | Promise<void>> = [];

    function persistJournal(entry: PendingJournal): void {
        insertJournal.run(
            entry.stage,
            entry.module,
            entry.command,
            entry.query,
            entry.bagVersion,
            entry.appVersion,
            entry.simulation,
            entry.devExecute,
            entry.bagJson,
            entry.outcome,
            entry.error
        );
    }

    function flushJournal(): void {
        const batch = pendingJournal.splice(0, pendingJournal.length);
        for (const entry of batch) {
            persistJournal(entry);
        }
    }

    const journal: Journal = {
        write(record) {
            const error =
                record.error === undefined || record.error === null
                    ? null
                    : record.error instanceof Error
                      ? record.error.message
                      : String(record.error);
            const entry: PendingJournal = {
                stage: record.stage,
                module: record.module,
                command: record.command ?? null,
                query: record.query ?? null,
                bagVersion: record.bagVersion,
                appVersion: record.appVersion,
                simulation: record.simulation ? 1 : 0,
                devExecute: record.devExecute ? 1 : 0,
                bagJson: JSON.stringify(record.bag),
                outcome: record.outcome ?? null,
                error
            };
            // Any open domain transaction locks the shared DB for the journal connection.
            if (inDomainTx) {
                pendingJournal.push(entry);
            } else {
                persistJournal(entry);
            }
        }
    };

    function flushSpawnQueue(): void {
        const batch = spawnQueue.splice(0, spawnQueue.length);
        if (batch.length === 0) {
            return;
        }
        void (async () => {
            for (const work of batch) {
                try {
                    await work();
                } catch (err) {
                    console.error('spawn failed', err);
                }
            }
        })();
    }

    const transaction: Transaction = {
        async run<T>(_key: string, fn: () => Promise<T>): Promise<T> {
            if (txContext.getStore()) {
                return fn();
            }
            const previous = txLock;
            let release!: () => void;
            txLock = new Promise<void>((resolve) => (release = resolve));
            await previous;
            try {
                db.exec('BEGIN');
                inDomainTx = true;
                try {
                    const result = await txContext.run(true, fn);
                    db.exec('COMMIT');
                    inDomainTx = false;
                    flushJournal();
                    flushSpawnQueue();
                    return result;
                } catch (error) {
                    spawnQueue.length = 0;
                    db.exec('ROLLBACK');
                    inDomainTx = false;
                    flushJournal();
                    throw error;
                }
            } finally {
                release();
            }
        }
    };

    const spawn: Spawn = (work) => {
        if (txContext.getStore()) {
            spawnQueue.push(work);
            return;
        }
        void Promise.resolve()
            .then(() => work())
            .catch((err) => {
                console.error('spawn failed', err);
            });
    };

    return {
        db,
        lookups,
        effects,
        gateways,
        journal,
        transaction,
        spawn,
        ...createNodeRuntime()
    };
}

export function readJournal(db: Database.Database): JournalRecord[] {
    const rows = db
        .prepare(
            `SELECT stage, module, command, query, bag_version, app_version, simulation, dev_execute, bag, outcome, error
             FROM journal ORDER BY id`
        )
        .all() as Array<{
        stage: JournalStage;
        module: string;
        command: string | null;
        query: string | null;
        bag_version: string;
        app_version: string;
        simulation: number;
        dev_execute: number;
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
            simulation: row.simulation === 1,
            devExecute: row.dev_execute === 1,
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
