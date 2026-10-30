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
    const names = command.choose.outcomes.map((o) => `'${o.name}'`);
    return names.length === 1 ? names[0]! : names.join(' | ');
}

export function bagFieldsForCommand(command: Command): BagFieldShape[] {
    const fields: BagFieldShape[] = [
        { name: 'id', ts: 'string', optional: false },
        { name: 'timestamp', ts: 'string', optional: false },
        { name: 'version', ts: 'string', optional: false }
    ];
    for (const p of command.params) {
        fields.push({
            name: p.name,
            ts: tsTypeFromExpr(p.type),
            optional: Boolean(p.optional)
        });
    }
    for (const pin of command.init?.pins ?? []) {
        fields.push({ name: pin.name, ts: pinTsType(pin), optional: true });
    }
    for (const set of command.choose.sets) {
        fields.push({ name: set.name, ts: tsTypeFromExpr(set.type), optional: true });
    }
    for (const call of command.choose.gatewayList?.calls ?? []) {
        const gateway = call.gateway.ref;
        if (!gateway) {
            continue;
        }
        fields.push({
            name: gateway.name,
            ts: tsTypeFromExpr(gateway.returnType),
            optional: true
        });
    }
    return fields;
}

export function bagFieldsForQuery(query: Query): BagFieldShape[] {
    const fields: BagFieldShape[] = [
        { name: 'id', ts: 'string', optional: false },
        { name: 'timestamp', ts: 'string', optional: false }
    ];
    for (const p of query.params) {
        fields.push({
            name: p.name,
            ts: tsTypeFromExpr(p.type),
            optional: Boolean(p.optional)
        });
    }
    for (const pin of query.init?.pins ?? []) {
        fields.push({ name: pin.name, ts: pinTsType(pin), optional: true });
    }
    for (const set of query.sets) {
        fields.push({ name: set.name, ts: tsTypeFromExpr(set.type), optional: true });
    }
    return fields;
}

/** @deprecated */
export const bagFieldsForOperation = bagFieldsForCommand;
/** @deprecated */
export const bagFieldsForRead = bagFieldsForQuery;

export { pinMethodName, tsTypeBody, tsTypeFromExpr, pinTsType, pascal };
