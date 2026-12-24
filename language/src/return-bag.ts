import {
    type Command,
    type EffectBinding,
    type EffectFunction,
    isTypeBody
} from './generated/ast.js';
import { CATCH_BAG_FIELDS } from './catch-bag.js';
import { typeSignature } from './type-signature.js';

export type ReturnProblem = {
    message: string;
    fieldName?: string;
};

export type ReturnMatch =
    | { kind: 'none' }
    | { kind: 'props'; fieldNames: string[] }
    | { kind: 'error'; messages: ReturnProblem[] };

export type EffectBagField = {
    bagName: string;
    signature: string;
    effect: EffectFunction;
    binding: EffectBinding;
};

export function effectBagFields(command: Command): EffectBagField[] {
    const byName = new Map<string, EffectBagField>();
    const bindings = [
        ...command.outcomes.flatMap((outcome) => outcome.effects),
        ...(command.catch?.effects ?? [])
    ];
    for (const binding of bindings) {
        const effect = binding.effect.ref;
        if (!effect || !binding.bagName || !binding.bagType) {
            continue;
        }
        if (!byName.has(binding.bagName)) {
            byName.set(binding.bagName, {
                bagName: binding.bagName,
                signature: typeSignature(binding.bagType),
                effect,
                binding
            });
        }
    }
    return [...byName.values()];
}

export type BagFieldSig = {
    name: string;
    signature: string;
};

export function commandBagSignatures(command: Command): BagFieldSig[] {
    const fields: BagFieldSig[] = [
        { name: 'id', signature: 'String' },
        { name: 'timestamp', signature: 'DateTime' }
    ];
    for (const param of command.params) {
        fields.push({ name: param.name, signature: typeSignature(param.type) });
    }
    for (const pin of command.pins) {
        fields.push({
            name: pin.name,
            signature: pin.kind === 'Uuid' ? 'String' : pin.type ? typeSignature(pin.type) : '?'
        });
    }
    for (const step of command.steps) {
        if (step.$type === 'AssignStep') {
            fields.push({ name: step.bagName, signature: typeSignature(step.bagType) });
        }
    }
    for (const field of effectBagFields(command)) {
        fields.push({ name: field.bagName, signature: field.signature });
    }
    if (command.catch) {
        const names = new Set(fields.map((field) => field.name));
        for (const field of CATCH_BAG_FIELDS) {
            if (!names.has(field.name)) {
                fields.push({ name: field.name, signature: field.signature });
            }
        }
    }
    return fields;
}

export function matchCommandReturn(command: Command): ReturnMatch {
    if (!command.returnType) {
        return { kind: 'none' };
    }
    const returnType = command.returnType;
    if (returnType.arrays.length > 0 || !isTypeBody(returnType.primary)) {
        return {
            kind: 'error',
            messages: [
                {
                    message:
                        'Command return must be a selection of top-level bag fields: { field: Type, ... }.'
                }
            ]
        };
    }
    const body = returnType.primary;
    if (body.fields.length === 0) {
        return {
            kind: 'error',
            messages: [{ message: 'Command return must select at least one bag field.' }]
        };
    }

    const bag = new Map(commandBagSignatures(command).map((entry) => [entry.name, entry]));
    const messages: ReturnProblem[] = [];
    for (const field of body.fields) {
        const entry = bag.get(field.name);
        if (!entry) {
            messages.push({
                message: `Return field '${field.name}' is not a top-level bag field.`,
                fieldName: field.name
            });
            continue;
        }
        const expected = typeSignature(field.type);
        if (entry.signature !== expected) {
            messages.push({
                message: `Return field '${field.name}' expects ${expected}, bag has ${entry.signature}.`,
                fieldName: field.name
            });
        }
    }
    if (messages.length > 0) {
        return { kind: 'error', messages };
    }
    return { kind: 'props', fieldNames: body.fields.map((field) => field.name) };
}

/** @deprecated use matchCommandReturn */
export const matchOperationReturn = matchCommandReturn;

/** @deprecated */
export type ReturningEffect = EffectBagField;
/** @deprecated */
export function returningEffects(command: Command): EffectBagField[] {
    return effectBagFields(command);
}
