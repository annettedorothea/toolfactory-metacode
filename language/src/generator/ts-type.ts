import {
    type Field,
    type Pin,
    type TypeBody,
    type TypeExpr,
    isNamedType,
    isPrimitive,
    isTypeBody
} from '../generated/ast.js';

export function tsTypeFromExpr(type: TypeExpr): string {
    return primaryTs(type.primary) + '[]'.repeat(type.arrays.length);
}

function primaryTs(primary: TypeExpr['primary']): string {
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
            default:
                return 'unknown';
        }
    }
    if (isNamedType(primary)) {
        const moduleName = primary.module?.ref?.name;
        const typeName = primary.decl.ref?.name ?? primary.decl.$refText;
        return moduleName && moduleName !== primary.decl.ref?.$container.name
            ? `${pascal(moduleName)}${typeName}`
            : typeName;
    }
    if (isTypeBody(primary)) {
        return tsTypeBody(primary);
    }
    return 'unknown';
}

export function tsTypeBody(body: TypeBody): string {
    if (body.fields.length === 0) {
        return 'Record<string, never>';
    }
    const fields = body.fields
        .map((f) => `${f.name}${f.optional ? '?' : ''}: ${tsTypeFromExpr(f.type)}`)
        .join('; ');
    return `{ ${fields} }`;
}

export function pinTsType(pin: Pin): string {
    if (pin.kind === 'Uuid') {
        return 'string';
    }
    if (pin.type) {
        return tsTypeFromExpr(pin.type);
    }
    return 'unknown';
}

export function fieldLine(field: Field): string {
    return `${field.name}${field.optional ? '?' : ''}: ${tsTypeFromExpr(field.type)}`;
}

export function pascal(name: string): string {
    return name.charAt(0).toUpperCase() + name.slice(1);
}

export function pinMethodName(pinName: string): string {
    return `pin${pascal(pinName)}`;
}
