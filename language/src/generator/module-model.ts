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
import type { BagFieldShape } from './bag-versions.js';

export type ModuleModel = {
    name: string;
    pascalName: string;
    version: string;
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
        version: file.version ?? 'v1',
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

export function bagFieldsForOperation(operation: Operation): BagFieldShape[] {
    const fields: BagFieldShape[] = [
        { name: 'id', ts: 'string', optional: false },
        { name: 'timestamp', ts: 'string', optional: false },
        { name: 'version', ts: 'string', optional: false }
    ];
    for (const p of operation.params) {
        fields.push({
            name: p.name,
            ts: tsTypeFromExpr(p.type),
            optional: Boolean(p.optional)
        });
    }
    for (const pin of operation.init?.pins ?? []) {
        fields.push({ name: pin.name, ts: pinTsType(pin), optional: true });
    }
    for (const set of operation.choose.sets) {
        fields.push({ name: set.name, ts: tsTypeFromExpr(set.type), optional: true });
    }
    return fields;
}

export function bagFieldsForRead(read: Read): BagFieldShape[] {
    const fields: BagFieldShape[] = [
        { name: 'id', ts: 'string', optional: false },
        { name: 'timestamp', ts: 'string', optional: false }
    ];
    for (const p of read.params) {
        fields.push({
            name: p.name,
            ts: tsTypeFromExpr(p.type),
            optional: Boolean(p.optional)
        });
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
