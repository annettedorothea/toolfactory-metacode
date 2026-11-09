import type { Command, Pin, Query, TypeExpr } from '../generated/ast.js';
import { isGatewayStep, isNamedType, isPrimitive, isTypeBody } from '../generated/ast.js';
import type { ModuleModel } from './module-model.js';

export type DevMcpCatalogConfig = {
    pathPrefix: string;
    module: string;
    out: string;
};

export type DevCatalogTool = {
    toolName: string;
    title: string;
    description: string;
    inputSchema: {
        type: 'object';
        properties: Record<string, JsonSchemaProp>;
        required: string[];
        additionalProperties: false;
    };
    binding: {
        kind: 'http';
        method: 'POST';
        path: string;
        params: Record<string, { in: 'body' }>;
    };
};

type JsonSchemaProp = {
    type?: string;
    description?: string;
    items?: JsonSchemaProp;
};

export function parseDevMcpCatalogConfig(raw: unknown): DevMcpCatalogConfig | undefined {
    if (raw === null || typeof raw !== 'object' || Array.isArray(raw)) {
        return undefined;
    }
    const block = (raw as { devMcpCatalog?: unknown }).devMcpCatalog;
    if (block === null || typeof block !== 'object' || Array.isArray(block)) {
        return undefined;
    }
    const cfg = block as Record<string, unknown>;
    if (
        typeof cfg.pathPrefix !== 'string' ||
        typeof cfg.module !== 'string' ||
        typeof cfg.out !== 'string'
    ) {
        throw new Error('metacode.config.json: devMcpCatalog requires pathPrefix, module, out');
    }
    return {
        pathPrefix: cfg.pathPrefix,
        module: cfg.module,
        out: cfg.out
    };
}

export function emitDevMcpCatalog(
    model: ModuleModel,
    config: DevMcpCatalogConfig
): DevCatalogTool[] {
    const prefix = config.pathPrefix.replace(/\/$/, '');
    const tools: DevCatalogTool[] = [];

    for (const command of model.commands) {
        tools.push(buildTool(command.name, command, prefix, config.module));
    }
    for (const query of model.queries) {
        tools.push(buildTool(query.name, query, prefix, config.module));
    }
    return tools;
}

function buildTool(
    op: string,
    operation: Command | Query,
    pathPrefix: string,
    moduleName: string
): DevCatalogTool {
    const properties: Record<string, JsonSchemaProp> = {};
    const required: string[] = [];
    const bindingParams: Record<string, { in: 'body' }> = {};

    for (const param of operation.params) {
        properties[param.name] = jsonSchemaFromExpr(param.type);
        if (!param.optional) {
            required.push(param.name);
        }
        bindingParams[param.name] = { in: 'body' };
    }

    for (const pin of operation.pins) {
        properties[pin.name] = {
            ...jsonSchemaFromPin(pin),
            description: 'Pin'
        };
        bindingParams[pin.name] = { in: 'body' };
    }

    for (const step of operation.steps) {
        if (!isGatewayStep(step)) {
            continue;
        }
        properties[step.bagName] = {
            ...jsonSchemaFromExpr(step.bagType),
            description: `Gateway stub for ${step.gateway.$refText} (used when simulation is on)`
        };
        bindingParams[step.bagName] = { in: 'body' };
    }

    properties.id = {
        type: 'string',
        description: 'Optional journal id of this call. Omit it and the server assigns one.'
    };
    bindingParams.id = { in: 'body' };
    properties.timestamp = {
        type: 'string',
        description: 'Optional call timestamp. Omit it and the server assigns one.'
    };
    bindingParams.timestamp = { in: 'body' };

    return {
        toolName: `dev_${op}`,
        title: `Dev: ${op}`,
        description: `Dev execute ${moduleName}/${op}. Pass params, pins, and optional gateway stubs (simulation) in the body (including optional id and timestamp).`,
        inputSchema: {
            type: 'object',
            properties,
            required,
            additionalProperties: false
        },
        binding: {
            kind: 'http',
            method: 'POST',
            path: `${pathPrefix}/${moduleName}/${op}`,
            params: bindingParams
        }
    };
}

function jsonSchemaFromPin(pin: Pin): JsonSchemaProp {
    if (pin.kind === 'Uuid') {
        return { type: 'string' };
    }
    if (pin.type) {
        return jsonSchemaFromExpr(pin.type);
    }
    return { type: 'string' };
}

function jsonSchemaFromExpr(type: TypeExpr): JsonSchemaProp {
    const primary = jsonSchemaPrimary(type.primary);
    let schema = primary;
    for (let i = 0; i < type.arrays.length; i++) {
        schema = { type: 'array', items: schema };
    }
    return schema;
}

function jsonSchemaPrimary(primary: TypeExpr['primary']): JsonSchemaProp {
    if (isPrimitive(primary)) {
        switch (primary.kind) {
            case 'String':
            case 'DateTime':
                return { type: 'string' };
            case 'Boolean':
                return { type: 'boolean' };
            case 'Integer':
            case 'Float':
                return { type: 'number' };
            default:
                return {};
        }
    }
    if (isNamedType(primary) || isTypeBody(primary)) {
        return { type: 'object' };
    }
    return {};
}

export function emitDevModuleJson(options: {
    serverName: string;
    catalogFileName: string;
}): string {
    return `${JSON.stringify(
        {
            serverName: options.serverName,
            serverVersion: '0.0.1',
            catalog: `./${options.catalogFileName}`
        },
        null,
        4
    )}\n`;
}
