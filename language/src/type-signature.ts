import { type Pin, type TypeExpr, isNamedType, isPrimitive, isTypeBody } from './generated/ast.js';

export function typeSignature(type: TypeExpr): string {
    return primarySignature(type.primary) + '[]'.repeat(type.arrays.length);
}

export function pinSignature(pin: Pin): string {
    if (pin.kind === 'Uuid') {
        return 'String';
    }
    if (pin.type) {
        return typeSignature(pin.type);
    }
    return '?';
}

function primarySignature(primary: TypeExpr['primary']): string {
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
                (field) => `${field.name}:${typeSignature(field.type)}${field.optional ? '?' : ''}`
            )
            .join(',');
        return `{${fields}}`;
    }
    return '?';
}
