import {
    type CanonFile,
    type EffectFunction,
    type Operation,
    type Read,
    type TypeDecl,
    type ViewFunction,
    isEffects,
    isOperation,
    isRead,
    isTypeDecl,
    isViews
} from '../generated/ast.js';
import { pascal, pinMethodName, pinTsType, tsTypeBody, tsTypeFromExpr } from './ts-type.js';

export type ModuleModel = {
    name: string;
    pascalName: string;
    types: TypeDecl[];
    views: ViewFunction[];
    effects: EffectFunction[];
    operations: Operation[];
    reads: Read[];
};

export function buildModuleModel(file: CanonFile): ModuleModel {
    const types: TypeDecl[] = [];
    const views: ViewFunction[] = [];
    const effects: EffectFunction[] = [];
    const operations: Operation[] = [];
    const reads: Read[] = [];

    for (const member of file.members) {
        if (isTypeDecl(member)) {
            types.push(member);
        } else if (isViews(member)) {
            views.push(...member.functions);
        } else if (isEffects(member)) {
            effects.push(...member.functions);
        } else if (isOperation(member)) {
            operations.push(member);
        } else if (isRead(member)) {
            reads.push(member);
        }
    }

    return {
        name: file.name,
        pascalName: pascal(file.name),
        types,
        views,
        effects,
        operations,
        reads
    };
}

export function outcomeUnion(operation: Operation): string {
    const names = operation.choose.outcomes.map((o) => `'${o.name}'`);
    return names.length === 1 ? names[0]! : names.join(' | ');
}

export function bagFieldsForOperation(
    operation: Operation
): Array<{ name: string; ts: string; optional: boolean }> {
    const fields: Array<{ name: string; ts: string; optional: boolean }> = [
        { name: 'id', ts: 'string', optional: false },
        { name: 'timestamp', ts: 'string', optional: false }
    ];
    for (const p of operation.params) {
        fields.push({ name: p.name, ts: tsTypeFromExpr(p.type), optional: false });
    }
    for (const pin of operation.init?.pins ?? []) {
        fields.push({ name: pin.name, ts: pinTsType(pin), optional: true });
    }
    for (const set of operation.choose.sets) {
        fields.push({ name: set.name, ts: tsTypeFromExpr(set.type), optional: true });
    }
    for (const outcome of operation.choose.outcomes) {
        for (const call of outcome.effects) {
            const effect = call.effect.ref;
            if (!effect?.returnType) {
                continue;
            }
            for (const field of effect.returnType.fields) {
                if (fields.some((f) => f.name === field.name)) {
                    continue;
                }
                fields.push({ name: field.name, ts: tsTypeFromExpr(field.type), optional: true });
            }
        }
    }
    return fields;
}

export function bagFieldsForRead(
    read: Read
): Array<{ name: string; ts: string; optional: boolean }> {
    const fields: Array<{ name: string; ts: string; optional: boolean }> = [
        { name: 'id', ts: 'string', optional: false },
        { name: 'timestamp', ts: 'string', optional: false }
    ];
    for (const p of read.params) {
        fields.push({ name: p.name, ts: tsTypeFromExpr(p.type), optional: false });
    }
    for (const pin of read.init?.pins ?? []) {
        fields.push({ name: pin.name, ts: pinTsType(pin), optional: true });
    }
    for (const set of read.sets) {
        fields.push({ name: set.name, ts: tsTypeFromExpr(set.type), optional: true });
    }
    return fields;
}

export { pinMethodName, tsTypeBody, tsTypeFromExpr, pinTsType, pascal };
