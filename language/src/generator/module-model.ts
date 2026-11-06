import {
    type MetacodeFile,
    type EffectFunction,
    type GatewayFunction,
    type Command,
    type Query,
    type TypeDecl,
    type LookupFunction,
    isEffects,
    isGateways,
    isCommand,
    isQuery,
    isTypeDecl,
    isLookups
} from '../generated/ast.js';
import { effectBagFields } from '../return-bag.js';
import { pascal, pinMethodName, pinTsType, tsTypeBody, tsTypeFromExpr } from './ts-type.js';
import type { BagFieldShape } from './bag-versions.js';

export type ModuleModel = {
    name: string;
    pascalName: string;
    version: string;
    types: TypeDecl[];
    lookups: LookupFunction[];
    effects: EffectFunction[];
    gateways: GatewayFunction[];
    commands: Command[];
    queries: Query[];
};

export function buildModuleModel(file: MetacodeFile): ModuleModel {
    const types: TypeDecl[] = [];
    const lookups: LookupFunction[] = [];
    const effects: EffectFunction[] = [];
    const gateways: GatewayFunction[] = [];
    const commands: Command[] = [];
    const queries: Query[] = [];

    for (const member of file.members) {
        if (isTypeDecl(member)) {
            types.push(member);
        } else if (isLookups(member)) {
            lookups.push(...member.functions);
        } else if (isEffects(member)) {
            effects.push(...member.functions);
        } else if (isGateways(member)) {
            gateways.push(...member.functions);
        } else if (isCommand(member)) {
            commands.push(member);
        } else if (isQuery(member)) {
            queries.push(member);
        }
    }

    return {
        name: file.name,
        pascalName: pascal(file.name),
        version: file.version ?? 'v1',
        types,
        lookups,
        effects,
        gateways,
        commands,
        queries
    };
}

export function outcomeUnion(command: Command): string {
    const names = command.outcomes.map((o) => `'${o.name}'`);
    return names.length === 1 ? names[0]! : names.join(' | ');
}

export function bagFieldsForCommand(command: Command): BagFieldShape[] {
    const home = command.$container.name;
    const fields: BagFieldShape[] = [
        { name: 'id', ts: 'string', optional: false },
        { name: 'timestamp', ts: 'string', optional: false },
        { name: 'bagVersion', ts: 'string', optional: false }
    ];
    for (const p of command.params) {
        fields.push({
            name: p.name,
            ts: tsTypeFromExpr(p.type, home),
            optional: Boolean(p.optional)
        });
    }
    for (const pin of command.pins) {
        fields.push({ name: pin.name, ts: pinTsType(pin, home), optional: true });
    }
    for (const set of command.sets) {
        fields.push({ name: set.name, ts: tsTypeFromExpr(set.type, home), optional: true });
    }
    for (const field of effectBagFields(command)) {
        fields.push({
            name: field.bagName,
            ts: tsTypeFromExpr(field.binding.bagType!, home),
            optional: true
        });
    }
    return fields;
}

export function bagFieldsForQuery(query: Query): BagFieldShape[] {
    const home = query.$container.name;
    const fields: BagFieldShape[] = [
        { name: 'id', ts: 'string', optional: false },
        { name: 'timestamp', ts: 'string', optional: false },
        { name: 'bagVersion', ts: 'string', optional: false }
    ];
    for (const p of query.params) {
        fields.push({
            name: p.name,
            ts: tsTypeFromExpr(p.type, home),
            optional: Boolean(p.optional)
        });
    }
    for (const pin of query.pins) {
        fields.push({ name: pin.name, ts: pinTsType(pin, home), optional: true });
    }
    for (const set of query.sets) {
        fields.push({ name: set.name, ts: tsTypeFromExpr(set.type, home), optional: true });
    }
    return fields;
}

/** @deprecated */
export const bagFieldsForOperation = bagFieldsForCommand;
/** @deprecated */
export const bagFieldsForRead = bagFieldsForQuery;

export { pinMethodName, tsTypeBody, tsTypeFromExpr, pinTsType, pascal };
