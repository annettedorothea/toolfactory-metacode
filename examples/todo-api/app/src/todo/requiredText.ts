import { invalid, type BagIds } from '../generated/utils/domainError.js';

export function requireText(bag: BagIds, value: unknown, name: string): void {
    if (typeof value !== 'string' || value.trim().length === 0) {
        invalid(bag, `${name} is required.`);
    }
}
