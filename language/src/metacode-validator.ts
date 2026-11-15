import type { AstNode, ValidationAcceptor, ValidationChecks } from 'langium';
import { AstUtils } from 'langium';
import type { MetacodeServices } from './metacode-module.js';
import {
    type MetacodeAstType,
    type MetacodeFile,
    type EffectBinding,
    type EffectFunction,
    type Field,
    type FollowTarget,
    type Call,
    type Spawn,
    type Command,
    type LookupFunction,
    type On,
    type Pin,
    type Query,
    type SetField,
    type GatewayStep,
    type TypeBody,
    type TypeDecl,
    type GatewayFunction,
    isEffects,
    isGateways,
    isLookups,
    isCommand,
    isQuery,
    isTypeBody,
    isTypeDecl,
    isSetField,
    isGatewayStep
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
        On: validator.checkOn,
        TypeDecl: validator.checkTypeDecl,
        TypeBody: validator.checkTypeBody,
        EffectFunction: validator.checkEffectFunction,
        LookupFunction: validator.checkLookupFunction,
        GatewayFunction: validator.checkGatewayFunction
    };
    registry.register(checks, validator);
}

type BagEntry = {
    name: string;
    signature: string;
    optional: boolean;
    node: AstNode;
};

const RESERVED_BAG_NAMES = new Set(['id', 'timestamp', 'bagVersion', 'credential']);
const RESERVED_PARAM_NAMES = new Set(['deps', 'bag', 'stage', 'outcome']);
const RESERVED_MODULE_NAMES = new Set(['generated', 'utils', 'journal']);
const RESERVED_TYPE_NAMES = new Set([
    'BagAuto',
    'Promise',
    'Record',
    'Journal',
    'JournalStage',
    'Runtime',
    'Transaction'
]);

export class MetacodeValidator {
    checkMetacodeFile = (file: MetacodeFile, accept: ValidationAcceptor): void => {
        if (RESERVED_MODULE_NAMES.has(file.name)) {
            accept('error', `Module name '${file.name}' is reserved.`, {
                node: file,
                property: 'name'
            });
        }

        let lookupsCount = 0;
        let effectsCount = 0;
        let gatewaysCount = 0;
        const namedMembers = new Map<string, AstNode>();
        const portFunctions = new Map<string, AstNode>();

        for (const member of file.members) {
            if (isLookups(member)) {
                lookupsCount += 1;
                if (lookupsCount > 1) {
                    accept('error', 'A module may have at most one lookups list.', {
                        node: member
                    });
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
        if (RESERVED_TYPE_NAMES.has(type.name) || type.name.endsWith('Bag')) {
            accept('error', `Type name '${type.name}' is reserved.`, {
                node: type,
                property: 'name'
            });
        }
        this.checkUniqueFieldNames(type.fields, accept, 'type field');
    };

    checkTypeBody = (body: TypeBody, accept: ValidationAcceptor): void => {
        this.checkUniqueFieldNames(body.fields, accept, 'type field');
    };

    checkEffectFunction = (fn: EffectFunction, accept: ValidationAcceptor): void => {
        this.checkUniqueFieldNames(fn.params, accept, 'effect parameter');
        this.checkReservedParamNames(fn.params, accept, 'effect parameter');
    };

    checkLookupFunction = (fn: LookupFunction, accept: ValidationAcceptor): void => {
        this.checkUniqueFieldNames(fn.params, accept, 'lookup parameter');
        this.checkReservedParamNames(fn.params, accept, 'lookup parameter');
    };

    checkGatewayFunction = (fn: GatewayFunction, accept: ValidationAcceptor): void => {
        this.checkUniqueFieldNames(fn.params, accept, 'gateway parameter');
        this.checkReservedParamNames(fn.params, accept, 'gateway parameter');
    };

    checkCommand = (command: Command, accept: ValidationAcceptor): void => {
        this.checkReservedFieldNames(command.params, accept, 'parameter');
        this.checkReservedPins(command.pins, accept);
        this.checkReservedSteps(command.steps, accept);

        const base = this.baseBag(command.params, command.pins, command.steps, command);
        this.reportDuplicateBagNames(base, accept);
        this.checkGatewaySteps(command.steps, base, accept);
        this.checkEffectBagBindings(command, base, accept);

        const outcomeNames = new Map<string, On>();
        for (const outcome of command.outcomes) {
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
                    command.returnType.arrays.length === 0 && isTypeBody(command.returnType.primary)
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

        this.checkCallCycles(command, accept);
    };

    checkQuery = (query: Query, accept: ValidationAcceptor): void => {
        this.checkReservedFieldNames(query.params, accept, 'parameter');
        this.checkReservedPins(query.pins, accept);
        this.checkReservedSteps(query.steps, accept);

        const bag = this.baseBag(query.params, query.pins, query.steps, query);
        this.reportDuplicateBagNames(bag, accept);
        this.checkGatewaySteps(query.steps, bag, accept);
        this.checkReturnFieldsInBag(query.returnType, bag, accept);
    };

    checkOn = (outcome: On, accept: ValidationAcceptor): void => {
        const command = outcome.$container;
        const base = this.baseBag(command.params, command.pins, command.steps, command);
        const bag = new Map(base.map((entry) => [entry.name, entry]));

        for (const binding of outcome.effects) {
            this.checkEffectBinding(binding, bag, accept);
            if (binding.bagName && binding.bagType) {
                bag.set(binding.bagName, {
                    name: binding.bagName,
                    signature: typeSignature(binding.bagType),
                    optional: true,
                    node: binding
                });
            }
        }

        this.checkFollowTargets(outcome.call, command, bag, 'Call', accept);
        this.checkFollowTargets(outcome.spawn, command, bag, 'Spawn', accept);
    };

    private checkFollowTargets(
        follow: Call | Spawn | undefined,
        command: Command,
        bag: Map<string, BagEntry>,
        kind: 'Call' | 'Spawn',
        accept: ValidationAcceptor
    ): void {
        if (!follow) {
            return;
        }
        const verb = kind === 'Call' ? 'call' : 'spawn';
        const home = AstUtils.getDocument(command).parseResult.value as MetacodeFile;
        const imported = new Set(home.imports.map((imp) => imp.module.$refText).filter(Boolean));

        for (const followTarget of follow.targets) {
            this.checkFollowTargetImport(followTarget, home, imported, accept);
            const target = followTarget.command.ref;
            if (!target) {
                continue;
            }
            if (target === command) {
                accept('error', `Command '${command.name}' cannot ${verb} itself.`, {
                    node: follow,
                    property: 'targets'
                });
                continue;
            }
            for (const param of target.params) {
                const entry = bag.get(param.name);
                if (!entry) {
                    if (!param.optional) {
                        accept(
                            'error',
                            `${kind} of '${target.name}' needs bag field '${param.name}'.`,
                            { node: follow, property: 'targets' }
                        );
                    }
                    continue;
                }
                const expected = typeSignature(param.type);
                if (entry.signature !== expected) {
                    accept(
                        'error',
                        `${kind} of '${target.name}' parameter '${param.name}' expects ${expected}, bag has ${entry.signature}.`,
                        { node: follow, property: 'targets' }
                    );
                }
            }
        }
    }

    private checkFollowTargetImport(
        followTarget: FollowTarget,
        home: MetacodeFile,
        imported: Set<string>,
        accept: ValidationAcceptor
    ): void {
        const moduleRef = followTarget.module;
        if (!moduleRef) {
            return;
        }
        const name = moduleRef.$refText;
        if (!name || name === home.name) {
            return;
        }
        if (!imported.has(name)) {
            accept('error', `Module '${name}' must be imported before use.`, {
                node: followTarget,
                property: 'module'
            });
        }
    }

    private checkCallCycles(command: Command, accept: ValidationAcceptor): void {
        for (const outcome of command.outcomes) {
            const call = outcome.call;
            if (!call) {
                continue;
            }
            for (const followTarget of call.targets) {
                const target = followTarget.command.ref;
                if (!target || target === command) {
                    continue;
                }
                const stack = new Set<Command>([command]);
                if (this.reachesCommand(target, command, stack)) {
                    accept('error', `Call cycle involving '${command.name}'.`, {
                        node: call,
                        property: 'targets'
                    });
                    return;
                }
            }
        }
    }

    private reachesCommand(current: Command, goal: Command, stack: Set<Command>): boolean {
        if (current === goal) {
            return true;
        }
        if (stack.has(current)) {
            return false;
        }
        stack.add(current);
        for (const outcome of current.outcomes) {
            for (const followTarget of outcome.call?.targets ?? []) {
                const target = followTarget.command.ref;
                if (target && this.reachesCommand(target, goal, stack)) {
                    return true;
                }
            }
        }
        stack.delete(current);
        return false;
    }

    private checkEffectBagBindings(
        command: Command,
        base: BagEntry[],
        accept: ValidationAcceptor
    ): void {
        const occupied = new Map(base.map((entry) => [entry.name, entry]));
        const bindings = new Map<string, { signature: string; node: AstNode }>();

        for (const outcome of command.outcomes) {
            for (const binding of outcome.effects) {
                if (!binding.bagName || !binding.bagType) {
                    continue;
                }
                if (RESERVED_BAG_NAMES.has(binding.bagName)) {
                    accept(
                        'error',
                        `'${binding.bagName}' is reserved for the automatic bag and cannot be an effect return.`,
                        { node: binding, property: 'bagName' }
                    );
                }
                const signature = typeSignature(binding.bagType);
                const previous = bindings.get(binding.bagName);
                if (previous) {
                    if (previous.signature !== signature) {
                        accept(
                            'error',
                            `Effect bag field '${binding.bagName}' has conflicting types ${previous.signature} and ${signature}.`,
                            { node: binding, property: 'bagName' }
                        );
                    }
                } else {
                    const collision = occupied.get(binding.bagName);
                    if (collision) {
                        accept(
                            'error',
                            `Effect bag field '${binding.bagName}' collides with an existing bag field.`,
                            { node: binding, property: 'bagName' }
                        );
                    }
                    bindings.set(binding.bagName, { signature, node: binding });
                }
            }
        }
    }

    private checkEffectBinding(
        binding: EffectBinding,
        bag: Map<string, BagEntry>,
        accept: ValidationAcceptor
    ): void {
        const effect = binding.effect.ref;
        if (!effect) {
            return;
        }

        if (effect.returnType) {
            if (!binding.bagName || !binding.bagType) {
                accept(
                    'error',
                    `Effect '${effect.name}' returns a value and must bind it as 'effectName bagField: Type'.`,
                    { node: binding, property: 'effect' }
                );
            } else {
                const expected = typeSignature(effect.returnType);
                const actual = typeSignature(binding.bagType);
                if (expected !== actual) {
                    accept(
                        'error',
                        `Effect '${effect.name}' returns ${expected}, bag binding declares ${actual}.`,
                        { node: binding, property: 'bagType' }
                    );
                }
            }
        } else if (binding.bagName || binding.bagType) {
            accept(
                'error',
                `Effect '${effect.name}' has no return type and cannot bind a bag field.`,
                { node: binding, property: 'bagName' }
            );
        }

        for (const param of effect.params) {
            const entry = bag.get(param.name);
            if (!entry) {
                if (!param.optional) {
                    accept('error', `Effect '${effect.name}' requires bag field '${param.name}'.`, {
                        node: binding,
                        property: 'effect'
                    });
                }
                continue;
            }
            const expected = typeSignature(param.type);
            if (entry.signature !== expected) {
                accept(
                    'error',
                    `Effect '${effect.name}' parameter '${param.name}' expects ${expected}, bag has ${entry.signature}.`,
                    { node: binding, property: 'effect' }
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

    private baseBag(
        params: Field[],
        pins: Pin[],
        steps: Array<SetField | GatewayStep>,
        owner: AstNode
    ): BagEntry[] {
        const entries: BagEntry[] = [
            { name: 'id', signature: 'String', optional: false, node: owner },
            { name: 'timestamp', signature: 'DateTime', optional: false, node: owner },
            { name: 'bagVersion', signature: 'String', optional: false, node: owner },
            { name: 'credential', signature: 'String', optional: true, node: owner }
        ];
        for (const param of params) {
            entries.push({
                name: param.name,
                signature: typeSignature(param.type),
                optional: Boolean(param.optional),
                node: param
            });
        }
        for (const pin of pins) {
            entries.push({
                name: pin.name,
                signature: pinSignature(pin),
                optional: false,
                node: pin
            });
        }
        for (const step of steps) {
            if (isSetField(step)) {
                entries.push({
                    name: step.name,
                    signature: typeSignature(step.type),
                    optional: true,
                    node: step
                });
            } else if (isGatewayStep(step)) {
                entries.push({
                    name: step.bagName,
                    signature: typeSignature(step.bagType),
                    optional: true,
                    node: step
                });
            }
        }
        return entries;
    }

    private checkReservedFieldNames(
        fields: Field[],
        accept: ValidationAcceptor,
        kind: string
    ): void {
        for (const field of fields) {
            if (RESERVED_BAG_NAMES.has(field.name) || RESERVED_PARAM_NAMES.has(field.name)) {
                accept('error', `'${field.name}' is reserved and cannot be a ${kind}.`, {
                    node: field,
                    property: 'name'
                });
            }
        }
    }

    private checkReservedParamNames(
        fields: Field[],
        accept: ValidationAcceptor,
        kind: string
    ): void {
        for (const field of fields) {
            if (RESERVED_PARAM_NAMES.has(field.name)) {
                accept('error', `'${field.name}' is reserved and cannot be a ${kind}.`, {
                    node: field,
                    property: 'name'
                });
            }
        }
    }

    private checkReservedPins(pins: Pin[], accept: ValidationAcceptor): void {
        for (const pin of pins) {
            if (RESERVED_BAG_NAMES.has(pin.name) || RESERVED_PARAM_NAMES.has(pin.name)) {
                accept('error', `'${pin.name}' is reserved and cannot be a pin.`, {
                    node: pin,
                    property: 'name'
                });
            }
        }
    }

    private checkReservedSteps(
        steps: Array<SetField | GatewayStep>,
        accept: ValidationAcceptor
    ): void {
        for (const step of steps) {
            if (isSetField(step)) {
                if (RESERVED_BAG_NAMES.has(step.name) || RESERVED_PARAM_NAMES.has(step.name)) {
                    accept('error', `'${step.name}' is reserved and cannot be a set field.`, {
                        node: step,
                        property: 'name'
                    });
                }
            } else if (isGatewayStep(step)) {
                if (
                    RESERVED_BAG_NAMES.has(step.bagName) ||
                    RESERVED_PARAM_NAMES.has(step.bagName)
                ) {
                    accept(
                        'error',
                        `'${step.bagName}' is reserved and cannot be a gateway bag field.`,
                        { node: step, property: 'bagName' }
                    );
                }
            }
        }
    }

    private checkGatewaySteps(
        steps: Array<SetField | GatewayStep>,
        initialBag: BagEntry[],
        accept: ValidationAcceptor
    ): void {
        const bagMap = new Map(initialBag.map((entry) => [entry.name, entry]));
        for (const step of steps) {
            if (isSetField(step)) {
                continue;
            }
            if (!isGatewayStep(step)) {
                continue;
            }
            const gateway = step.gateway.ref;
            if (!gateway) {
                continue;
            }
            const expected = typeSignature(gateway.returnType);
            const actual = typeSignature(step.bagType);
            if (expected !== actual) {
                accept(
                    'error',
                    `Gateway '${gateway.name}' returns ${expected}, bag binding declares ${actual}.`,
                    { node: step, property: 'bagType' }
                );
            }
            for (const param of gateway.params) {
                const entry = bagMap.get(param.name);
                if (!entry) {
                    if (!param.optional) {
                        accept(
                            'error',
                            `Gateway '${gateway.name}' needs bag field '${param.name}'.`,
                            { node: step, property: 'gateway' }
                        );
                    }
                    continue;
                }
                const expectedParam = typeSignature(param.type);
                if (entry.signature !== expectedParam) {
                    accept(
                        'error',
                        `Gateway '${gateway.name}' parameter '${param.name}' expects ${expectedParam}, bag has ${entry.signature}.`,
                        { node: step, property: 'gateway' }
                    );
                }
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
