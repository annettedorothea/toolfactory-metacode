import { type EffectFunction, type Command, isTypeBody } from './generated/ast.js';
import { typeSignature } from './type-signature.js';

export type ReturningEffect = {
    name: string;
    effect: EffectFunction;
    signature: string;
};

export type ReturnProblem = {
    message: string;
    fieldName?: string;
};

export type ReturnMatch =
    | { kind: 'none' }
    | { kind: 'value'; effectName: string }
    | { kind: 'props'; effectNames: string[] }
    | { kind: 'error'; messages: ReturnProblem[] };

export function returningEffects(command: Command): ReturningEffect[] {
    const byName = new Map<string, ReturningEffect>();
    for (const outcome of command.choose.outcomes) {
        for (const call of outcome.effectList?.calls ?? []) {
            const effect = call.effect.ref;
            if (!effect?.returnType) {
                continue;
            }
            const signature = typeSignature(effect.returnType);
            if (!byName.has(effect.name)) {
                byName.set(effect.name, { name: effect.name, effect, signature });
            }
        }
    }
    return [...byName.values()];
}

export function matchCommandReturn(command: Command): ReturnMatch {
    if (!command.returnType) {
        return { kind: 'none' };
    }
    const effects = returningEffects(command);
    const byName = new Map(effects.map((effect) => [effect.name, effect]));
    const returnType = command.returnType;
    const body =
        returnType.arrays.length === 0 && isTypeBody(returnType.primary)
            ? returnType.primary
            : undefined;

    if (body && body.fields.length > 0 && body.fields.every((field) => byName.has(field.name))) {
        const messages: ReturnProblem[] = [];
        for (const field of body.fields) {
            const effect = byName.get(field.name);
            if (!effect) {
                continue;
            }
            const expected = typeSignature(field.type);
            if (effect.signature !== expected) {
                messages.push({
                    message: `Return field '${field.name}' expects ${expected}, effect returns ${effect.signature}.`,
                    fieldName: field.name
                });
            }
        }
        if (messages.length > 0) {
            return { kind: 'error', messages };
        }
        return { kind: 'props', effectNames: body.fields.map((field) => field.name) };
    }

    const returnSig = typeSignature(returnType);
    const valueMatches = effects.filter((effect) => effect.signature === returnSig);
    if (valueMatches.length === 1) {
        return { kind: 'value', effectName: valueMatches[0]!.name };
    }
    if (valueMatches.length > 1) {
        const names = valueMatches.map((effect) => effect.name).join(', ');
        return {
            kind: 'error',
            messages: [{ message: `Return type matches more than one effect (${names}).` }]
        };
    }

    if (body && body.fields.length > 0) {
        const messages = body.fields
            .filter((field) => !byName.has(field.name))
            .map((field) => ({
                message: `Return field '${field.name}' is not an effect return of this command.`,
                fieldName: field.name
            }));
        if (messages.length > 0) {
            return { kind: 'error', messages };
        }
    }

    return {
        kind: 'error',
        messages: [{ message: 'Return type is not an effect return of this command.' }]
    };
}

/** @deprecated use matchCommandReturn */
export const matchOperationReturn = matchCommandReturn;
