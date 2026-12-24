import type { Field, TypeBody, TypeDecl, TypeExpr } from '../generated/ast.js';
import { isNamedType, isPrimitive, isTypeBody } from '../generated/ast.js';

export type JsonSchema = {
    type?: string;
    format?: string;
    properties?: Record<string, JsonSchema>;
    required?: string[];
    items?: JsonSchema;
    $ref?: string;
    additionalProperties?: boolean;
    description?: string;
};

export type JsonSchemaOptions = {
    namedTypes?: 'ref' | 'object';
};

const defaultOptions: Required<JsonSchemaOptions> = {
    namedTypes: 'ref'
};

export function namedSchemaRef(typeName: string): JsonSchema {
    return { $ref: `#/components/schemas/${typeName}` };
}

export function jsonSchemaFromFields(
    fields: readonly Field[],
    options: JsonSchemaOptions = {}
): JsonSchema {
    const properties: Record<string, JsonSchema> = {};
    const required: string[] = [];
    for (const field of fields) {
        properties[field.name] = jsonSchemaFromExpr(field.type, options);
        if (!field.optional) {
            required.push(field.name);
        }
    }
    const schema: JsonSchema = {
        type: 'object',
        properties
    };
    if (required.length > 0) {
        schema.required = required;
    }
    return schema;
}

export function jsonSchemaFromTypeBody(
    body: TypeBody,
    options: JsonSchemaOptions = {}
): JsonSchema {
    return jsonSchemaFromFields(body.fields, options);
}

export function jsonSchemaFromTypeDecl(
    decl: TypeDecl,
    options: JsonSchemaOptions = {}
): JsonSchema {
    return jsonSchemaFromFields(decl.fields, options);
}

export function jsonSchemaFromExpr(type: TypeExpr, options: JsonSchemaOptions = {}): JsonSchema {
    const opts = { ...defaultOptions, ...options };
    let schema = jsonSchemaPrimary(type.primary, opts);
    for (let i = 0; i < type.arrays.length; i++) {
        schema = { type: 'array', items: schema };
    }
    return schema;
}

function jsonSchemaPrimary(
    primary: TypeExpr['primary'],
    options: Required<JsonSchemaOptions>
): JsonSchema {
    if (isPrimitive(primary)) {
        switch (primary.kind) {
            case 'String':
                return { type: 'string' };
            case 'DateTime':
                return { type: 'string', format: 'date-time' };
            case 'Boolean':
                return { type: 'boolean' };
            case 'Integer':
                return { type: 'integer' };
            case 'Float':
                return { type: 'number' };
            case 'Any':
                return {};
            case 'CatchError':
                return {
                    type: 'object',
                    properties: {
                        message: { type: 'string' },
                        status: { type: 'integer' },
                        kind: { type: 'string' },
                        code: { type: 'string' }
                    },
                    required: ['message']
                };
            default:
                return {};
        }
    }
    if (isNamedType(primary)) {
        if (options.namedTypes === 'object') {
            return { type: 'object' };
        }
        const typeName = primary.decl.ref?.name ?? primary.decl.$refText;
        return namedSchemaRef(typeName);
    }
    if (isTypeBody(primary)) {
        return jsonSchemaFromTypeBody(primary, options);
    }
    return {};
}
