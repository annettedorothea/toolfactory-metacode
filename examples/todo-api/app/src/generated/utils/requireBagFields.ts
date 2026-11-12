export function requireBagFields<T extends object, K extends keyof T>(
    bag: T,
    fields: readonly K[]
): asserts bag is T & { [P in K]-?: NonNullable<T[P]> } {
    for (const name of fields) {
        if (bag[name] === undefined || bag[name] === null) {
            throw new Error(`Missing bag field '${String(name)}'`);
        }
    }
}
