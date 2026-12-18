import type { Command, Pin, Query, TypeExpr } from '../generated/ast.js';
import { isAssignStep, isNamedType, isPrimitive, isTypeBody } from '../generated/ast.js';
import type { ModuleModel } from './module-model.js';

export type DevMcpCatalogConfig = {
    pathPrefix: string;
    modules: string[];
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
    auth: 'public' | 'protected';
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
    const block = (raw as Record<string, unknown>).devMcpCatalog;
    if (block === null || typeof block !== 'object' || Array.isArray(block)) {
        return undefined;
    }
    const cfg = block as Record<string, unknown>;
    if (typeof cfg.pathPrefix !== 'string' || typeof cfg.out !== 'string') {
        throw new Error('metacode.config.json: devMcpCatalog requires pathPrefix, modules, out');
    }
    if (
        !Array.isArray(cfg.modules) ||
        cfg.modules.length === 0 ||
        !cfg.modules.every((m) => typeof m === 'string' && m.length > 0)
    ) {
        throw new Error('metacode.config.json: devMcpCatalog.modules must be a non-empty string array');
    }
    return {
        pathPrefix: cfg.pathPrefix,
        modules: cfg.modules as string[],
        out: cfg.out
    };
}

export function emitDevMcpCatalog(
    models: ModuleModel[],
    config: DevMcpCatalogConfig
): DevCatalogTool[] {
    const prefix = config.pathPrefix.replace(/\/$/, '');
    const tools: DevCatalogTool[] = [];

    for (const model of models) {
        for (const command of model.commands) {
            tools.push(buildTool(command.name, command, prefix, model.name));
        }
        for (const query of model.queries) {
            tools.push(buildTool(query.name, query, prefix, model.name));
        }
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
        if (!isAssignStep(step) || !step.gateway) {
            continue;
        }
        properties[step.bagName] = {
            ...jsonSchemaFromExpr(step.bagType),
            description: `Optional gateway stub for ${step.gateway.$refText}`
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
    properties.credential = {
        type: 'string',
        description: 'Optional opaque credential for this call (adapter/transport).'
    };
    bindingParams.credential = { in: 'body' };

    return {
        toolName: `dev_${moduleName}_${op}`,
        title: `Dev: ${moduleName}.${op}`,
        description: `Dev execute ${moduleName}/${op}. Pass params, pins, optional gateway stubs, and optional id/timestamp/credential in the body.`,
        inputSchema: {
            type: 'object',
            properties,
            required,
            additionalProperties: false
        },
        auth: 'public',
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
                return { type: 'integer' };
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
