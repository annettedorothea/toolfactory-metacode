import type { Field, MetacodeFile } from '../generated/ast.js';
import { jsonSchemaFromExpr, jsonSchemaFromFields, type JsonSchema } from './json-schema.js';
import { buildNamedSchemas, buildOperationSchemas } from './emit-operation-schemas.js';
import { buildModuleModel } from './module-model.js';
import type { ApiModel, ResolvedHttpOperation } from '../api-model.js';
import { CALL_ID_QUERY, isCallIdParam } from '../api-model.js';
import { stringifyYaml } from './yaml.js';

export function emitOpenApiYaml(model: ApiModel, modules: MetacodeFile[]): string {
    return stringifyYaml(buildOpenApiDocument(model, modules));
}

export function buildOpenApiDocument(
    model: ApiModel,
    modules: MetacodeFile[]
): Record<string, unknown> {
    const imported = modules.filter((module) => model.imports.includes(module.name));
    const schemas: Record<string, JsonSchema> = {};
    for (const module of imported) {
        Object.assign(schemas, buildNamedSchemas(buildModuleModel(module)));
    }

    const paths: Record<string, Record<string, unknown>> = {};
    let anyUuid = false;
    let anyBearer = false;

    for (const operation of model.operations) {
        const rel = operation.path.startsWith('/') ? operation.path : `/${operation.path}`;
        const method = operation.method.toLowerCase();
        const item: Record<string, unknown> = {
            operationId: operation.maps
                ? `${operation.maps.module}_${operation.maps.operation}`
                : `${operation.method}_${rel}`,
            summary: operation.summary ?? operation.maps?.operation ?? rel,
            description: operation.description
        };
        if (operation.authBearer) {
            anyBearer = true;
            item.security = [{ bearerAuth: [] }];
        }

        const parameters: unknown[] = [];
        const bodyFields: Field[] = [];
        for (const param of operation.params) {
            if (isCallIdParam(param)) {
                anyUuid = true;
                parameters.push({ $ref: '#/components/parameters/Uuid' });
                continue;
            }
            if (param.location === 'body') {
                const field = operation.domain?.params.find((entry) => entry.name === param.name);
                if (field) {
                    bodyFields.push(field);
                }
                continue;
            }
            const field = operation.domain?.params.find((entry) => entry.name === param.name);
            parameters.push({
                name: param.name,
                in: param.location,
                required: !param.optional,
                schema: field ? jsonSchemaFromExpr(field.type) : { type: 'string' }
            });
        }
        if (parameters.length > 0) {
            item.parameters = parameters;
        }
        if (bodyFields.length > 0) {
            item.requestBody = {
                required: bodyFields.some((field) => !field.optional),
                content: {
                    'application/json': {
                        schema: jsonSchemaFromFields(bodyFields)
                    }
                }
            };
        }

        const responses: Record<string, unknown> = {
            '200': successResponse(operation, imported)
        };
        responses['400'] = { description: 'Invalid input' };
        if (operation.authBearer) {
            responses['401'] = { description: 'Missing or wrong API key' };
        }
        item.responses = responses;

        paths[rel] ??= {};
        paths[rel]![method] = item;
    }

    const components: Record<string, unknown> = { schemas };
    if (anyUuid) {
        components.parameters = {
            Uuid: {
                name: CALL_ID_QUERY,
                in: 'query',
                required: false,
                schema: { type: 'string' },
                description:
                    'Optional id of this call. For createCategory/createTodo this becomes the entity id. Omit it and the server assigns one.',
                example: 'call-1'
            }
        };
    }
    if (anyBearer) {
        components.securitySchemes = {
            bearerAuth: {
                type: 'http',
                scheme: 'bearer',
                description: 'Demo API key as Bearer token (expected value demo-api-key).'
            }
        };
    }

    return {
        openapi: '3.0.3',
        info: {
            title: model.title,
            version: model.version
        },
        paths,
        components
    };
}

function successResponse(
    operation: ResolvedHttpOperation,
    modules: MetacodeFile[]
): Record<string, unknown> {
    if (!operation.domain?.hasReturn || !operation.maps) {
        return { description: operation.summary ?? 'OK' };
    }
    const module = modules.find((entry) => entry.name === operation.maps!.module);
    if (!module) {
        return { description: operation.summary ?? 'OK' };
    }
    const schemas = buildOperationSchemas(buildModuleModel(module));
    const output = schemas[operation.maps.operation]?.output;
    if (!output) {
        return { description: operation.summary ?? 'OK' };
    }
    return {
        description: operation.summary ?? 'OK',
        content: {
            'application/json': {
                schema: output
            }
        }
    };
}
