export type DomainErrorKind =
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
