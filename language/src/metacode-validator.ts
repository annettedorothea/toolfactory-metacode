import type { AstNode, ValidationAcceptor, ValidationChecks } from 'langium';
import type { MetacodeServices } from './metacode-module.js';
import {
    type MetacodeAstType,
    type MetacodeFile,
    type EffectCall,
    type EffectFunction,
    type Field,
    type Command,
    type GatewayCall,
    type GatewayFunction,
    type LookupFunction,
    type Outcome,
    type Pin,
    type Query,
    type SetField,
    type TypeBody,
    type TypeDecl,
    isEffects,
    isGateways,
    isLookups,
    isCommand,
    isQuery,
    isTypeBody,
    isTypeDecl
} from './generated/ast.js';
import { matchCommandReturn } from './return-bag.js';
import { pinSignature, typeSignature } from './type-signature.js';

export function registerValidationChecks(services: MetacodeServices) {
    const registry = services.validation.ValidationRegistry;
    const validator = services.validation.MetacodeValidator;
    const checks: ValidationChecks<MetacodeAstType> = {
        MetacodeFile: validator.checkMetacodeFile,
        Command: validator.checkCommand,
        Query: validator.checkQuery,
        Outcome: validator.checkOutcome,
        TypeDecl: validator.checkTypeDecl,
        EffectFunction: validator.checkEffectFunction,
        LookupFunction: validator.checkLookupFunction,
        GatewayFunction: validator.checkGatewayFunction
    };
    registry.register(checks, validator);
}

type BagEntry = {
    name: string;
    signature: string;
    node: AstNode;
};

const RESERVED_BAG_NAMES = new Set(['id', 'timestamp']);

export class MetacodeValidator {
    checkMetacodeFile = (file: MetacodeFile, accept: ValidationAcceptor): void => {
        let lookupsCount = 0;
        let effectsCount = 0;
        let gatewaysCount = 0;
        const namedMembers = new Map<string, AstNode>();
        const portFunctions = new Map<string, AstNode>();

        for (const member of file.members) {
            if (isLookups(member)) {
                lookupsCount += 1;
                if (lookupsCount > 1) {
                    accept('error', 'A module may have at most one lookups list.', { node: member });
                }
                for (const fn of member.functions) {
                    this.claimName(portFunctions, fn.name, fn, accept, 'lookups/effects/gateways');
                }
            } else if (isEffects(member)) {
                effectsCount += 1;
                if (effectsCount > 1) {
                    accept('error', 'A module may have at most one effects list.', {
                        node: member
                    });
                }
                for (const fn of member.functions) {
                    this.claimName(portFunctions, fn.name, fn, accept, 'lookups/effects/gateways');
                }
            } else if (isGateways(member)) {
                gatewaysCount += 1;
                if (gatewaysCount > 1) {
                    accept('error', 'A module may have at most one gateways list.', {
                        node: member
                    });
                }
                for (const fn of member.functions) {
                    this.claimName(portFunctions, fn.name, fn, accept, 'lookups/effects/gateways');
                }
            } else if (isTypeDecl(member) || isCommand(member) || isQuery(member)) {
                this.claimName(namedMembers, member.name, member, accept, 'module member');
            }
        }

        const imports = new Map<string, AstNode>();
        for (const imp of file.imports) {
            const name = imp.module.$refText;
            if (!name) {
                continue;
            }
            const previous = imports.get(name);
            if (previous) {
                accept('error', `Duplicate import of module '${name}'.`, {
                    node: imp,
                    property: 'module'
                });
            } else {
                imports.set(name, imp);
            }
        }
    };

    checkTypeDecl = (type: TypeDecl, accept: ValidationAcceptor): void => {
        this.checkUniqueFieldNames(type.fields, accept, 'type field');
    };

    checkEffectFunction = (fn: EffectFunction, accept: ValidationAcceptor): void => {
        this.checkUniqueFieldNames(fn.params, accept, 'effect parameter');
    };

    checkLookupFunction = (fn: LookupFunction, accept: ValidationAcceptor): void => {
        this.checkUniqueFieldNames(fn.params, accept, 'lookup parameter');
    };

    checkGatewayFunction = (fn: GatewayFunction, accept: ValidationAcceptor): void => {
        this.checkUniqueFieldNames(fn.params, accept, 'gateway parameter');
    };

    checkCommand = (command: Command, accept: ValidationAcceptor): void => {
        this.checkReservedFieldNames(command.params, accept, 'parameter');
        this.checkReservedPins(command.init?.pins ?? [], accept);
        this.checkReservedSets(command.choose.sets, accept);

        const gatewayCalls = command.choose.gatewayList?.calls ?? [];
        this.checkChooseGateways(command, gatewayCalls, accept);

        const base = this.baseBag(
            command.params,
            command.init?.pins ?? [],
            command.choose.sets,
            gatewayCalls,
            command
        );
        this.reportDuplicateBagNames(base, accept);

        const outcomeNames = new Map<string, Outcome>();
        for (const outcome of command.choose.outcomes) {
            const previous = outcomeNames.get(outcome.name);
            if (previous) {
                accept('error', `Duplicate outcome name '${outcome.name}'.`, {
                    node: outcome,
                    property: 'name'
                });
            } else {
                outcomeNames.set(outcome.name, outcome);
            }
        }

        if (command.returnType) {
            const match = matchCommandReturn(command);
            if (match.kind === 'error') {
                const body =
                    command.returnType.arrays.length === 0 &&
                    isTypeBody(command.returnType.primary)
                        ? command.returnType.primary
                        : undefined;
                for (const problem of match.messages) {
                    const field = body?.fields.find((item) => item.name === problem.fieldName);
                    accept('error', problem.message, {
                        node: field ?? command.returnType,
                        property: field ? 'name' : undefined
                    });
                }
            }
        }

        this.checkTriggerCycles(command, accept);
    };

    checkQuery = (query: Query, accept: ValidationAcceptor): void => {
        this.checkReservedFieldNames(query.params, accept, 'parameter');
        this.checkReservedPins(query.init?.pins ?? [], accept);
        this.checkReservedSets(query.sets, accept);

        const bag = this.baseBag(query.params, query.init?.pins ?? [], query.sets, [], query);
        this.reportDuplicateBagNames(bag, accept);
        this.checkReturnFieldsInBag(query.returnType, bag, accept);
    };

    checkOutcome = (outcome: Outcome, accept: ValidationAcceptor): void => {
        const command = outcome.$container.$container;
        const gatewayCalls = command.choose.gatewayList?.calls ?? [];
        const base = this.baseBag(
            command.params,
            command.init?.pins ?? [],
            command.choose.sets,
            gatewayCalls,
            command
        );
        const bag = new Map(base.map((entry) => [entry.name, entry]));

        for (const call of outcome.effectList?.calls ?? []) {
            this.checkEffectCall(call, bag, accept);
        }

        if (outcome.triggers) {
            for (const link of outcome.triggers.targets) {
                const target = link.command.ref;
                if (!target) {
                    continue;
                }
                if (target === command) {
                    accept('error', `Command '${command.name}' cannot trigger itself.`, {
                        node: link,
                        property: 'command'
                    });
                }
            }
        }
    };

    private checkChooseGateways(
        command: Command,
        calls: GatewayCall[],
        accept: ValidationAcceptor
    ): void {
        const seen = new Set<string>();
        for (const call of calls) {
            const name = call.gateway.$refText;
            if (!name) {
                continue;
            }
            if (seen.has(name)) {
                accept('error', `Duplicate gateway '${name}' in choose.`, {
                    node: call,
                    property: 'gateway'
                });
            } else {
                seen.add(name);
            }
            if (RESERVED_BAG_NAMES.has(name)) {
                accept(
                    'error',
                    `'${name}' is reserved for the automatic bag and cannot be a gateway return.`,
                    { node: call, property: 'gateway' }
                );
            }
            for (const param of command.params) {
                if (param.name === name) {
                    accept('error', `Gateway '${name}' collides with parameter '${name}'.`, {
                        node: call,
                        property: 'gateway'
                    });
                }
            }
            for (const pin of command.init?.pins ?? []) {
                if (pin.name === name) {
                    accept('error', `Gateway '${name}' collides with pin '${name}'.`, {
                        node: call,
                        property: 'gateway'
                    });
                }
            }
            for (const set of command.choose.sets) {
                if (set.name === name) {
                    accept('error', `Gateway '${name}' collides with set '${name}'.`, {
                        node: call,
                        property: 'gateway'
                    });
                }
            }
        }
    }

    private checkEffectCall(
        call: EffectCall,
        bag: Map<string, BagEntry>,
        accept: ValidationAcceptor
    ): void {
        const effect = call.effect.ref;
        if (!effect) {
            return;
        }

        for (const param of effect.params) {
            const entry = bag.get(param.name);
            if (!entry) {
                accept('error', `Effect '${effect.name}' requires bag field '${param.name}'.`, {
                    node: call,
                    property: 'effect'
                });
                continue;
            }
            const expected = typeSignature(param.type);
            if (entry.signature !== expected) {
                accept(
                    'error',
                    `Effect '${effect.name}' parameter '${param.name}' expects ${expected}, bag has ${entry.signature}.`,
                    { node: call, property: 'effect' }
                );
            }
        }
    }

    private checkReturnFieldsInBag(
        returnType: TypeBody,
        bag: BagEntry[],
        accept: ValidationAcceptor,
        context?: string
    ): void {
        const byName = new Map(bag.map((entry) => [entry.name, entry]));
        const suffix = context ? ` for ${context}` : '';
        for (const field of returnType.fields) {
            const entry = byName.get(field.name);
            if (!entry) {
                accept('error', `Return field '${field.name}' is not in the bag${suffix}.`, {
                    node: field,
                    property: 'name'
                });
                continue;
            }
            const expected = typeSignature(field.type);
            if (entry.signature !== expected) {
                accept(
                    'error',
                    `Return field '${field.name}' expects ${expected}, bag has ${entry.signature}${suffix}.`,
                    { node: field, property: 'name' }
                );
            }
        }
    }

    private checkTriggerCycles(command: Command, accept: ValidationAcceptor): void {
        const visiting = new Set<Command>();
        const visited = new Set<Command>();

        const visit = (current: Command, from: Command, reportOn: AstNode): boolean => {
            if (visiting.has(current)) {
                accept('error', `Trigger cycle involving command '${current.name}'.`, {
                    node: reportOn
                });
                return true;
            }
            if (visited.has(current)) {
                return false;
            }
            visiting.add(current);
            for (const outcome of current.choose.outcomes) {
                for (const link of outcome.triggers?.targets ?? []) {
                    const target = link.command.ref;
                    if (!target) {
                        continue;
                    }
                    const reportNode = current === from ? link : reportOn;
                    if (visit(target, from, reportNode)) {
                        visiting.delete(current);
                        return true;
                    }
                }
            }
            visiting.delete(current);
            visited.add(current);
            return false;
        };

        for (const outcome of command.choose.outcomes) {
            for (const link of outcome.triggers?.targets ?? []) {
                const target = link.command.ref;
                if (!target || target === command) {
                    continue;
                }
                visiting.clear();
                visiting.add(command);
                visit(target, command, link);
                visiting.delete(command);
            }
        }
    }

    private baseBag(
        params: Field[],
        pins: Pin[],
        sets: SetField[],
        gatewayCalls: GatewayCall[],
        owner: AstNode
    ): BagEntry[] {
        const entries: BagEntry[] = [
            { name: 'id', signature: 'String', node: owner },
            { name: 'timestamp', signature: 'DateTime', node: owner }
        ];
        for (const param of params) {
            entries.push({
                name: param.name,
                signature: typeSignature(param.type),
                node: param
            });
        }
        for (const pin of pins) {
            entries.push({
                name: pin.name,
                signature: pinSignature(pin),
                node: pin
            });
        }
        for (const set of sets) {
            entries.push({ name: set.name, signature: typeSignature(set.type), node: set });
        }
        for (const call of gatewayCalls) {
            const gateway = call.gateway.ref;
            if (!gateway) {
                continue;
            }
            entries.push({
                name: gateway.name,
                signature: typeSignature(gateway.returnType),
                node: call
            });
        }
        return entries;
    }

    private checkReservedFieldNames(
        fields: Field[],
        accept: ValidationAcceptor,
        kind: string
    ): void {
        for (const field of fields) {
            if (RESERVED_BAG_NAMES.has(field.name)) {
                accept(
                    'error',
                    `'${field.name}' is reserved for the automatic bag and cannot be a ${kind}.`,
                    { node: field, property: 'name' }
                );
            }
        }
    }

    private checkReservedPins(pins: Pin[], accept: ValidationAcceptor): void {
        for (const pin of pins) {
            if (RESERVED_BAG_NAMES.has(pin.name)) {
                accept(
                    'error',
                    `'${pin.name}' is reserved for the automatic bag and cannot be a pin.`,
                    { node: pin, property: 'name' }
                );
            }
        }
    }

    private checkReservedSets(sets: SetField[], accept: ValidationAcceptor): void {
        for (const set of sets) {
            if (RESERVED_BAG_NAMES.has(set.name)) {
                accept(
                    'error',
                    `'${set.name}' is reserved for the automatic bag and cannot be a set field.`,
                    { node: set, property: 'name' }
                );
            }
        }
    }

    private reportDuplicateBagNames(entries: BagEntry[], accept: ValidationAcceptor): void {
        const seen = new Map<string, BagEntry>();
        for (const entry of entries) {
            const previous = seen.get(entry.name);
            if (previous) {
                accept('error', `Duplicate bag field '${entry.name}'.`, { node: entry.node });
            } else {
                seen.set(entry.name, entry);
            }
        }
    }

    private checkUniqueFieldNames(fields: Field[], accept: ValidationAcceptor, kind: string): void {
        const seen = new Map<string, Field>();
        for (const field of fields) {
            const previous = seen.get(field.name);
            if (previous) {
                accept('error', `Duplicate ${kind} '${field.name}'.`, {
                    node: field,
                    property: 'name'
                });
            } else {
                seen.set(field.name, field);
            }
        }
    }

    private claimName(
        names: Map<string, AstNode>,
        name: string,
        node: AstNode,
        accept: ValidationAcceptor,
        kind: string
    ): void {
        const previous = names.get(name);
        if (previous) {
            accept('error', `Duplicate ${kind} name '${name}'.`, { node });
        } else {
            names.set(name, node);
        }
    }
}
