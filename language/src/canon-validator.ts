import type { AstNode, ValidationAcceptor, ValidationChecks } from 'langium';
import type { CanonServices } from './canon-module.js';
import {
    type CanonAstType,
    type CanonFile,
    type EffectCall,
    type EffectFunction,
    type Field,
    type Operation,
    type Outcome,
    type Pin,
    type Read,
    type SetField,
    type TypeBody,
    type TypeDecl,
    type TypeExpr,
    type ViewFunction,
    isEffects,
    isNamedType,
    isOperation,
    isPrimitive,
    isRead,
    isTypeBody,
    isTypeDecl,
    isViews
} from './generated/ast.js';

export function registerValidationChecks(services: CanonServices) {
    const registry = services.validation.ValidationRegistry;
    const validator = services.validation.CanonValidator;
    const checks: ValidationChecks<CanonAstType> = {
        CanonFile: validator.checkCanonFile,
        Operation: validator.checkOperation,
        Read: validator.checkRead,
        Outcome: validator.checkOutcome,
        TypeDecl: validator.checkTypeDecl,
        EffectFunction: validator.checkEffectFunction,
        ViewFunction: validator.checkViewFunction
    };
    registry.register(checks, validator);
}

type BagEntry = {
    name: string;
    signature: string;
    node: AstNode;
};

const RESERVED_BAG_NAMES = new Set(['id', 'timestamp']);

export class CanonValidator {
    checkCanonFile = (file: CanonFile, accept: ValidationAcceptor): void => {
        let viewsCount = 0;
        let effectsCount = 0;
        const namedMembers = new Map<string, AstNode>();
        const portFunctions = new Map<string, AstNode>();

        for (const member of file.members) {
            if (isViews(member)) {
                viewsCount += 1;
                if (viewsCount > 1) {
                    accept('error', 'A module may have at most one views list.', { node: member });
                }
                for (const fn of member.functions) {
                    this.claimName(portFunctions, fn.name, fn, accept, 'views/effects');
                }
            } else if (isEffects(member)) {
                effectsCount += 1;
                if (effectsCount > 1) {
                    accept('error', 'A module may have at most one effects list.', {
                        node: member
                    });
                }
                for (const fn of member.functions) {
                    this.claimName(portFunctions, fn.name, fn, accept, 'views/effects');
                }
            } else if (isTypeDecl(member) || isOperation(member) || isRead(member)) {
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
        if (fn.returnType) {
            this.checkUniqueFieldNames(fn.returnType.fields, accept, 'effect return field');
            this.checkReservedFieldNames(fn.returnType.fields, accept, 'effect return field');
        }
    };

    checkViewFunction = (fn: ViewFunction, accept: ValidationAcceptor): void => {
        this.checkUniqueFieldNames(fn.params, accept, 'view parameter');
    };

    checkOperation = (operation: Operation, accept: ValidationAcceptor): void => {
        this.checkReservedFieldNames(operation.params, accept, 'parameter');
        this.checkReservedPins(operation.init?.pins ?? [], accept);
        this.checkReservedSets(operation.choose.sets, accept);
        if (operation.returnType) {
            this.checkReservedFieldNames(operation.returnType.fields, accept, 'return field');
        }

        const base = this.baseBag(
            operation.params,
            operation.init?.pins ?? [],
            operation.choose.sets,
            operation
        );
        this.reportDuplicateBagNames(base, accept);

        const outcomeNames = new Map<string, Outcome>();
        for (const outcome of operation.choose.outcomes) {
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

        if (operation.returnType) {
            for (const outcome of operation.choose.outcomes) {
                const bag = this.outcomeBag(base, outcome);
                this.checkReturnFieldsInBag(
                    operation.returnType,
                    bag,
                    accept,
                    `outcome '${outcome.name}'`
                );
            }
        }

        this.checkTriggerCycles(operation, accept);
    };

    checkRead = (read: Read, accept: ValidationAcceptor): void => {
        this.checkReservedFieldNames(read.params, accept, 'parameter');
        this.checkReservedPins(read.init?.pins ?? [], accept);
        this.checkReservedSets(read.sets, accept);
        this.checkReservedFieldNames(read.returnType.fields, accept, 'return field');

        const bag = this.baseBag(read.params, read.init?.pins ?? [], read.sets, read);
        this.reportDuplicateBagNames(bag, accept);
        this.checkReturnFieldsInBag(read.returnType, bag, accept);
    };

    checkOutcome = (outcome: Outcome, accept: ValidationAcceptor): void => {
        const operation = outcome.$container.$container;
        const base = this.baseBag(
            operation.params,
            operation.init?.pins ?? [],
            operation.choose.sets,
            operation
        );
        const bag = new Map(base.map((entry) => [entry.name, entry]));

        for (const call of outcome.effects) {
            this.checkEffectCall(call, bag, accept);
        }

        if (outcome.triggers) {
            for (const link of outcome.triggers.targets) {
                const target = link.operation.ref;
                if (!target) {
                    continue;
                }
                if (target === operation) {
                    accept('error', `Operation '${operation.name}' cannot trigger itself.`, {
                        node: link,
                        property: 'operation'
                    });
                }
            }
        }
    };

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
            const expected = this.typeSignature(param.type);
            if (entry.signature !== expected) {
                accept(
                    'error',
                    `Effect '${effect.name}' parameter '${param.name}' expects ${expected}, bag has ${entry.signature}.`,
                    { node: call, property: 'effect' }
                );
            }
        }

        if (!effect.returnType) {
            return;
        }

        for (const field of effect.returnType.fields) {
            const signature = this.typeSignature(field.type);
            const existing = bag.get(field.name);
            if (existing) {
                accept(
                    'error',
                    `Effect return field '${field.name}' collides with existing bag field.`,
                    { node: call, property: 'effect' }
                );
                continue;
            }
            bag.set(field.name, { name: field.name, signature, node: call });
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
            const expected = this.typeSignature(field.type);
            if (entry.signature !== expected) {
                accept(
                    'error',
                    `Return field '${field.name}' expects ${expected}, bag has ${entry.signature}${suffix}.`,
                    { node: field, property: 'name' }
                );
            }
        }
    }

    private checkTriggerCycles(operation: Operation, accept: ValidationAcceptor): void {
        const visiting = new Set<Operation>();
        const visited = new Set<Operation>();

        const visit = (current: Operation, from: Operation, reportOn: AstNode): boolean => {
            if (visiting.has(current)) {
                accept('error', `Trigger cycle involving operation '${current.name}'.`, {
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
                    const target = link.operation.ref;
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

        for (const outcome of operation.choose.outcomes) {
            for (const link of outcome.triggers?.targets ?? []) {
                const target = link.operation.ref;
                if (!target || target === operation) {
                    continue;
                }
                visiting.clear();
                visiting.add(operation);
                visit(target, operation, link);
                visiting.delete(operation);
            }
        }
    }

    private baseBag(params: Field[], pins: Pin[], sets: SetField[], owner: AstNode): BagEntry[] {
        const entries: BagEntry[] = [
            { name: 'id', signature: 'String', node: owner },
            { name: 'timestamp', signature: 'DateTime', node: owner }
        ];
        for (const param of params) {
            entries.push({
                name: param.name,
                signature: this.typeSignature(param.type),
                node: param
            });
        }
        for (const pin of pins) {
            entries.push({
                name: pin.name,
                signature: this.pinSignature(pin),
                node: pin
            });
        }
        for (const set of sets) {
            entries.push({ name: set.name, signature: this.typeSignature(set.type), node: set });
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

    private outcomeBag(base: BagEntry[], outcome: Outcome): BagEntry[] {
        const bag = new Map(base.map((entry) => [entry.name, entry]));
        for (const call of outcome.effects) {
            const effect = call.effect.ref;
            if (!effect?.returnType) {
                continue;
            }
            for (const field of effect.returnType.fields) {
                if (bag.has(field.name)) {
                    continue;
                }
                bag.set(field.name, {
                    name: field.name,
                    signature: this.typeSignature(field.type),
                    node: call
                });
            }
        }
        return [...bag.values()];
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

    private pinSignature(pin: Pin): string {
        if (pin.kind === 'Uuid') {
            return 'String';
        }
        if (pin.type) {
            return this.typeSignature(pin.type);
        }
        return '?';
    }

    private typeSignature(type: TypeExpr): string {
        return this.primarySignature(type.primary) + '[]'.repeat(type.arrays.length);
    }

    private primarySignature(primary: TypeExpr['primary']): string {
        if (isPrimitive(primary)) {
            return primary.kind;
        }
        if (isNamedType(primary)) {
            const decl = primary.decl.ref;
            const moduleName = primary.module?.ref?.name ?? decl?.$container.name;
            const typeName = decl?.name ?? primary.decl.$refText;
            return moduleName ? `${moduleName}.${typeName}` : typeName;
        }
        if (isTypeBody(primary)) {
            const fields = primary.fields
                .map(
                    (field) =>
                        `${field.name}:${this.typeSignature(field.type)}${field.optional ? '?' : ''}`
                )
                .join(',');
            return `{${fields}}`;
        }
        return '?';
    }
}
