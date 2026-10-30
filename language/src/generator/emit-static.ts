export function emitUuid(): string {
    return `import { randomUUID } from 'node:crypto';

export function uuid(): string {
    return randomUUID();
}
`;
}

export function emitNow(): string {
    return `export function now(): string {
    return new Date().toISOString();
}
`;
}

export function emitRequireBagFields(): string {
    return `export function requireBagFields<T extends object, K extends keyof T>(
    bag: T,
    fields: readonly K[]
): asserts bag is T & { [P in K]-?: NonNullable<T[P]> } {
    for (const name of fields) {
        if (bag[name] === undefined || bag[name] === null) {
            throw new Error(\`Missing bag field '\${String(name)}'\`);
        }
    }
}
`;
}

export function emitJournal(): string {
    return `export type JournalStage = 'beforeInit' | 'beforeChoose' | 'beforeEffects';

export type JournalRecord<TBag extends object = object> = {
    stage: JournalStage
    module: string
    operation: string
    bag: TBag
    outcome?: string
    error?: unknown
};

export interface Journal {
    write<TBag extends object>(record: JournalRecord<TBag>): void | Promise<void>
}
`;
}

export function emitIndex(): string {
    return `export { uuid } from './generated/utils/uuid.js';
export { now } from './generated/utils/now.js';
export type { Journal, JournalRecord, JournalStage } from './generated/journal/journal.js';
`;
}
