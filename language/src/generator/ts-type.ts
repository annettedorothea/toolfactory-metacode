import {
    type Field,
    type Pin,
    type TypeBody,
    type TypeExpr,
    isNamedType,
    isPrimitive,
    isTypeBody
} from '../generated/ast.js';

export type NamedTypeRef = {
    moduleName: string;
    typeName: string;
    local: boolean;
};

export function tsTypeFromExpr(type: TypeExpr, homeModule?: string): string {
    return primaryTs(type.primary, homeModule) + '[]'.repeat(type.arrays.length);
}

function primaryTs(primary: TypeExpr['primary'], homeModule?: string): string {
    if (isPrimitive(primary)) {
        switch (primary.kind) {
            case 'String':
            case 'DateTime':
                return 'string';
            case 'Boolean':
                return 'boolean';
            case 'Integer':
            case 'Float':
                return 'number';
            case 'Any':
                return 'unknown';
            case 'CatchError':
                return 'CatchError';
            default:
                return 'unknown';
        }
    }
    if (isNamedType(primary)) {
        const typeName = primary.decl.ref?.name ?? primary.decl.$refText;
        const owningModule =
            primary.module?.ref?.name ?? primary.decl.ref?.$container.name ?? homeModule;
        if (homeModule && owningModule && owningModule !== homeModule) {
            return `${pascal(owningModule)}${typeName}`;
        }
        return typeName;
    }
    if (isTypeBody(primary)) {
        return tsTypeBody(primary, homeModule);
    }
    return 'unknown';
}

export function tsTypeBody(body: TypeBody, homeModule?: string): string {
    if (body.fields.length === 0) {
        return 'Record<string, never>';
    }
    const fields = body.fields
        .map((f) => `${f.name}${f.optional ? '?' : ''}: ${tsTypeFromExpr(f.type, homeModule)}`)
        .join('; ');
    return `{ ${fields} }`;
}

export function collectNamedTypeRefs(type: TypeExpr, homeModule: string): NamedTypeRef[] {
    const found: NamedTypeRef[] = [];
    walkType(type, homeModule, found);
    return found;
}

export function usesCatchError(type: TypeExpr): boolean {
    const primary = type.primary;
    if (isPrimitive(primary)) {
        return primary.kind === 'CatchError';
    }
    if (isTypeBody(primary)) {
        return primary.fields.some((field) => usesCatchError(field.type));
    }
    return false;
}

function walkType(type: TypeExpr, homeModule: string, found: NamedTypeRef[]): void {
    const primary = type.primary;
    if (isNamedType(primary)) {
        const typeName = primary.decl.ref?.name ?? primary.decl.$refText;
        if (!/^[A-Z][A-Za-z0-9]*$/.test(typeName)) {
            return;
        }
        const owningModule =
            primary.module?.ref?.name ?? primary.decl.ref?.$container.name ?? homeModule;
        found.push({
            moduleName: owningModule,
            typeName,
            local: owningModule === homeModule
        });
        return;
    }
    if (isTypeBody(primary)) {
        for (const field of primary.fields) {
            walkType(field.type, homeModule, found);
        }
    }
}

export function pinTsType(pin: Pin, homeModule?: string): string {
    if (pin.kind === 'Uuid') {
        return 'string';
    }
    if (pin.type) {
        return tsTypeFromExpr(pin.type, homeModule);
    }
    return 'unknown';
}

export function fieldLine(field: Field, homeModule?: string): string {
    return `${field.name}${field.optional ? '?' : ''}: ${tsTypeFromExpr(field.type, homeModule)}`;
}

export function pascal(name: string): string {
    return name.charAt(0).toUpperCase() + name.slice(1);
}

export function pinMethodName(pinName: string): string {
    return `pin${pascal(pinName)}`;
}

export function computeMethodName(fieldName: string): string {
    return `compute${pascal(fieldName)}`;
}

export function ensureMethodName(name: string): string {
    return `ensure${pascal(name)}`;
}
