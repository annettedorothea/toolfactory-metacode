export function migrateBag(
    command: string,
    _bagVersion: string,
    bag: object
): { command: string; bag: object } {
    return { command, bag };
}
