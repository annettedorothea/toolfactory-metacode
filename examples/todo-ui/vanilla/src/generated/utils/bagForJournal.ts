export const REDACTED_CREDENTIAL = 'XXXXXX';

export function bagForJournal<T extends { credential?: string }>(
    bag: T,
    flags: { devExecute: boolean }
): T {
    if (flags.devExecute) {
        return bag;
    }
    if (bag.credential === undefined) {
        return bag;
    }
    return { ...bag, credential: REDACTED_CREDENTIAL };
}
