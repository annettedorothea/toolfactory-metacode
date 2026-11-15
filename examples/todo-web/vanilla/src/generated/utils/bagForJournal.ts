export const REDACTED_CREDENTIAL = 'XXXXXX';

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
