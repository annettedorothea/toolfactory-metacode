import type { Command, Query, TypeExpr } from '../generated/ast.js';
import { isTypeBody } from '../generated/ast.js';
import {
    jsonSchemaFromExpr,
    jsonSchemaFromFields,
    jsonSchemaFromTypeBody,
    jsonSchemaFromTypeDecl,
    type JsonSchema
} from './json-schema.js';
import type { ModuleModel } from './module-model.js';

export type OperationSchema = {
    input: JsonSchema;
    output?: JsonSchema;
};

export function buildNamedSchemas(model: ModuleModel): Record<string, JsonSchema> {
    const schemas: Record<string, JsonSchema> = {};
    for (const typeDecl of model.types) {
        schemas[typeDecl.name] = jsonSchemaFromTypeDecl(typeDecl);
    }
    return schemas;
}

export function buildOperationSchemas(model: ModuleModel): Record<string, OperationSchema> {
    const schemas: Record<string, OperationSchema> = {};
    for (const command of model.commands) {
        schemas[command.name] = operationSchemaFromCommand(command);
    }
    for (const query of model.queries) {
        schemas[query.name] = operationSchemaFromQuery(query);
    }
    return schemas;
}

function operationSchemaFromCommand(command: Command): OperationSchema {
    const schema: OperationSchema = {
        input: jsonSchemaFromFields(command.params)
    };
    if (command.returnType) {
        schema.output = outputFromReturnType(command.returnType);
    }
    return schema;
}

function operationSchemaFromQuery(query: Query): OperationSchema {
    return {
        input: jsonSchemaFromFields(query.params),
        output: jsonSchemaFromTypeBody(query.returnType)
    };
}

function outputFromReturnType(returnType: TypeExpr): JsonSchema {
    if (isTypeBody(returnType.primary) && returnType.arrays.length === 0) {
        return jsonSchemaFromTypeBody(returnType.primary);
    }
    return jsonSchemaFromExpr(returnType);
}

export function emitOperationSchemas(model: ModuleModel): string {
    const namedSchemas = buildNamedSchemas(model);
    const operationSchemas = buildOperationSchemas(model);
    return [
        'export const namedSchemas = ',
        `${stringifySchema(namedSchemas)} as const;`,
        '',
        'export const operationSchemas = ',
        `${stringifySchema(operationSchemas)} as const;`,
        ''
    ].join('\n');
}

function stringifySchema(value: unknown): string {
    return JSON.stringify(value, null, 4);
}
