import {
    type MetacodeFile,
    type EffectFunction,
    type GatewayFunction,
    type AssignStep,
    type EnsureStep,
    type Command,
    type Query,
    type TypeDecl,
    type LookupFunction,
    isEffects,
    isGateways,
    isCommand,
    isQuery,
    isTypeDecl,
    isLookups,
    isAssignStep,
    isEnsureStep
} from '../generated/ast.js';
import { CATCH_BAG_FIELDS } from '../catch-bag.js';
import { effectBagFields } from '../return-bag.js';
import {
    pascal,
    pinMethodName,
    pinTsType,
    computeMethodName,
    ensureMethodName,
    tsTypeBody,
    tsTypeFromExpr
} from './ts-type.js';

export type BagFieldShape = {
    name: string;
    ts: string;
    optional: boolean;
};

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

export function assignStepsOf(op: Command | Query): AssignStep[] {
    return op.steps.filter(isAssignStep);
}

export function ensureStepsOf(op: Command | Query): EnsureStep[] {
    return op.steps.filter(isEnsureStep);
}

export function computeAssignsOf(op: Command | Query): AssignStep[] {
    return assignStepsOf(op).filter((step) => step.compute === 'compute');
}

export function needsResolveOutcome(command: Command): boolean {
    return command.outcomes.length >= 2;
}

export function commandNeedsFunctions(command: Command): boolean {
    return (
        command.pins.length > 0 ||
        computeAssignsOf(command).length > 0 ||
        ensureStepsOf(command).length > 0 ||
        needsResolveOutcome(command)
    );
}

export function queryNeedsFunctions(query: Query): boolean {
    return (
        query.pins.length > 0 ||
        computeAssignsOf(query).length > 0 ||
        ensureStepsOf(query).length > 0
    );
}

export function gatewayAssignsOf(op: Command | Query): AssignStep[] {
    return assignStepsOf(op).filter((step) => Boolean(step.gateway));
}

export function lookupAssignsOf(op: Command | Query): AssignStep[] {
    return assignStepsOf(op).filter((step) => Boolean(step.lookup));
}

function bagFieldsFromSteps(op: Command | Query, home: string): BagFieldShape[] {
    const fields: BagFieldShape[] = [];
    for (const step of op.steps) {
        if (isAssignStep(step)) {
            fields.push({
                name: step.bagName,
                ts: tsTypeFromExpr(step.bagType, home),
                optional: true
            });
        }
    }
    return fields;
}

export function bagFieldsForCommand(command: Command): BagFieldShape[] {
    const home = command.$container.name;
    const fields: BagFieldShape[] = [
        { name: 'id', ts: 'string', optional: false },
        { name: 'timestamp', ts: 'string', optional: false },
        { name: 'bagVersion', ts: 'string', optional: false },
        { name: 'credential', ts: 'string', optional: true }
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
    fields.push(...bagFieldsFromSteps(command, home));
    for (const field of effectBagFields(command)) {
        fields.push({
            name: field.bagName,
            ts: tsTypeFromExpr(field.binding.bagType!, home),
            optional: true
        });
    }
    if (command.catch) {
        const names = new Set(fields.map((field) => field.name));
        for (const field of CATCH_BAG_FIELDS) {
            if (!names.has(field.name)) {
                fields.push({ name: field.name, ts: field.ts, optional: true });
            }
        }
    }
    return fields;
}

export function bagFieldsForQuery(query: Query): BagFieldShape[] {
    const home = query.$container.name;
    const fields: BagFieldShape[] = [
        { name: 'id', ts: 'string', optional: false },
        { name: 'timestamp', ts: 'string', optional: false },
        { name: 'bagVersion', ts: 'string', optional: false },
        { name: 'credential', ts: 'string', optional: true }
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
    fields.push(...bagFieldsFromSteps(query, home));
    return fields;
}

/** @deprecated */
export const bagFieldsForOperation = bagFieldsForCommand;
/** @deprecated */
export const bagFieldsForRead = bagFieldsForQuery;

export {
    pinMethodName,
    computeMethodName,
    ensureMethodName,
    tsTypeBody,
    tsTypeFromExpr,
    pinTsType,
    pascal
};
