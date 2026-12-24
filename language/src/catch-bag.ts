import type { Command } from './generated/ast.js';

export const CATCH_ERROR_SIGNATURE = 'CatchError';

export const CATCH_ERROR_FIELDS = [
    { name: 'message', signature: 'String', ts: 'string', optional: false },
    { name: 'status', signature: 'Integer', ts: 'number', optional: true },
    { name: 'kind', signature: 'String', ts: 'string', optional: true },
    { name: 'code', signature: 'String', ts: 'string', optional: true }
] as const;

export const CATCH_BAG_FIELDS = [
    { name: 'error', signature: CATCH_ERROR_SIGNATURE, ts: 'CatchError', optional: true }
] as const;

export type CatchBagField = (typeof CATCH_BAG_FIELDS)[number];

export function catchBagFields(command: Command): CatchBagField[] {
    if (!command.catch) {
        return [];
    }
    return [...CATCH_BAG_FIELDS];
}

export function catchErrorField(name: string): (typeof CATCH_ERROR_FIELDS)[number] | undefined {
    return CATCH_ERROR_FIELDS.find((field) => field.name === name);
}

export const CATCH_ERROR_TS = `{
    message: string
    status?: number
    kind?: string
    code?: string
}`;
