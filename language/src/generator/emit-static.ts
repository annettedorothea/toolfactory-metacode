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

export function emitDomainError(): string {
    return `export type DomainErrorKind =
    | 'invalid'
    | 'missing'
    | 'denied'
    | 'unauthenticated'
    | 'conflict';

export type BagIds = {
    id: string
    timestamp: string
};

export class DomainError extends Error {
    readonly kind: DomainErrorKind;
    readonly requestId: string;
    readonly timestamp: string;

    constructor(kind: DomainErrorKind, bag: BagIds, message?: string) {
        super(message ?? kind);
        this.name = 'DomainError';
        this.kind = kind;
        this.requestId = bag.id;
        this.timestamp = bag.timestamp;
    }
}

export function invalid(bag: BagIds, message?: string): never {
    throw new DomainError('invalid', bag, message);
}

export function missing(bag: BagIds, message?: string): never {
    throw new DomainError('missing', bag, message);
}

export function denied(bag: BagIds, message?: string): never {
    throw new DomainError('denied', bag, message);
}

export function unauthenticated(bag: BagIds, message?: string): never {
    throw new DomainError('unauthenticated', bag, message);
}

export function conflict(bag: BagIds, message?: string): never {
    throw new DomainError('conflict', bag, message);
}
`;
}

export function emitJournal(appVersion: string): string {
    return `export const APP_VERSION = '${appVersion}';

export type JournalStage = 'beforePins' | 'beforeResolve' | 'afterResolve' | 'beforeReturn';

export type JournalRecord<TBag extends object = object> = {
    stage: JournalStage
    module: string
    command?: string
    query?: string
    bagVersion: string
    appVersion: string
    bag: TBag
    outcome?: string
    error?: unknown
};

export interface Journal {
    write<TBag extends object>(record: JournalRecord<TBag>): void | Promise<void>
}
`;
}

export function emitTransaction(): string {
    return `export interface Transaction {
    begin(): void | Promise<void>
    commit(): void | Promise<void>
    rollback(): void | Promise<void>
}
`;
}

export function emitIndex(): string {
    return `export { uuid } from './generated/utils/uuid.js';
export { now } from './generated/utils/now.js';
export {
    DomainError,
    invalid,
    missing,
    denied,
    unauthenticated,
    conflict
} from './generated/utils/domainError.js';
export type { DomainErrorKind, BagIds } from './generated/utils/domainError.js';
export type { Journal, JournalRecord, JournalStage } from './generated/journal/journal.js';
export { APP_VERSION } from './generated/journal/journal.js';
export type { Transaction } from './generated/utils/transaction.js';
`;
}
