export function emitRuntime(): string {
    return `export type Runtime = {
    uuid: () => string
    now: () => string
};

export type SimulationFlag = {
    simulation: boolean
};

export type DevExecuteFlag = {
    devExecute: boolean
};
`;
}

export function emitBagForJournal(): string {
    return `export const REDACTED_CREDENTIAL = 'XXXXXX';

export function bagForJournal<T extends { credential?: string }>(
    bag: T,
    flags: { simulation: boolean; devExecute: boolean }
): T {
    if (flags.devExecute || flags.simulation) {
        return bag;
    }
    if (bag.credential === undefined) {
        return bag;
    }
    return { ...bag, credential: REDACTED_CREDENTIAL };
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
    return `import { bagForJournal } from '../utils/bagForJournal.js';

export const APP_VERSION = '${appVersion}';

export type JournalStage = 'beforePins' | 'beforeResolve' | 'afterResolve' | 'beforeReturn';

export type JournalRecord<TBag extends object = object> = {
    stage: JournalStage
    module: string
    command?: string
    query?: string
    bagVersion: string
    appVersion: string
    simulation: boolean
    devExecute: boolean
    bag: TBag
    outcome?: string
    error?: unknown
};

export interface Journal {
    write<TBag extends object>(record: JournalRecord<TBag>): void | Promise<void>
}

export function journalWriter<TBag extends { bagVersion: string; credential?: string }>(
    deps: { journal: Journal; simulation: boolean; devExecute: boolean },
    target: { module: string; command?: string; query?: string },
    bag: TBag
) {
    return async (stage: JournalStage, extra: { outcome?: string; error?: unknown } = {}): Promise<void> => {
        await deps.journal.write({
            stage,
            ...target,
            bagVersion: bag.bagVersion,
            appVersion: APP_VERSION,
            simulation: deps.simulation,
            devExecute: deps.devExecute,
            bag: bagForJournal(bag, deps),
            ...extra
        });
    };
}
`;
}

export function emitSpawn(): string {
    return `export type Spawn = (work: () => void | Promise<void>) => void
`;
}

export function emitTransaction(): string {
    return `export type Transaction = {
    run<T>(key: string, fn: () => Promise<T>): Promise<T>
};
`;
}
