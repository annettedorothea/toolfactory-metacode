import type { Command, Pin, Query, TypeExpr } from '../generated/ast.js';
import { isAssignStep, isNamedType, isPrimitive, isTypeBody } from '../generated/ast.js';
import type { ModuleModel } from './module-model.js';

export type McpCatalogMode = 'dev' | 'simulation' | 'product';

export type DevMcpCatalogConfig = {
    pathPrefix: string;
    modules: string[];
    out: string;
    mode: McpCatalogMode;
};

export type DevCatalogTool = {
    toolName: string;
    title: string;
    description: string;
    annotations?: { readOnlyHint: true; openWorldHint: false };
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

function parseCatalogBlock(
    raw: unknown,
    key: 'devMcpCatalog' | 'simulationMcpCatalog' | 'productMcpCatalog',
    mode: McpCatalogMode
): DevMcpCatalogConfig | undefined {
    if (raw === null || typeof raw !== 'object' || Array.isArray(raw)) {
        return undefined;
    }
    const block = (raw as Record<string, unknown>)[key];
    if (block === null || typeof block !== 'object' || Array.isArray(block)) {
        return undefined;
    }
    const cfg = block as Record<string, unknown>;
    if (typeof cfg.pathPrefix !== 'string' || typeof cfg.out !== 'string') {
        throw new Error(`metacode.config.json: ${key} requires pathPrefix, modules, out`);
    }
    if (
        !Array.isArray(cfg.modules) ||
        cfg.modules.length === 0 ||
        !cfg.modules.every((m) => typeof m === 'string' && m.length > 0)
    ) {
        throw new Error(`metacode.config.json: ${key}.modules must be a non-empty string array`);
    }
    return {
        pathPrefix: cfg.pathPrefix,
        modules: cfg.modules as string[],
        out: cfg.out,
        mode
    };
}

export function parseDevMcpCatalogConfig(raw: unknown): DevMcpCatalogConfig | undefined {
    return parseCatalogBlock(raw, 'devMcpCatalog', 'dev');
}

export function parseSimulationMcpCatalogConfig(raw: unknown): DevMcpCatalogConfig | undefined {
    return parseCatalogBlock(raw, 'simulationMcpCatalog', 'simulation');
}

export function parseProductMcpCatalogConfig(raw: unknown): DevMcpCatalogConfig | undefined {
    return parseCatalogBlock(raw, 'productMcpCatalog', 'product');
}

export function emitDevMcpCatalog(
    models: ModuleModel[],
    config: DevMcpCatalogConfig
): DevCatalogTool[] {
    const prefix = config.pathPrefix.replace(/\/$/, '');
    if (config.mode === 'product') {
        return emitProductTools(models, prefix);
    }
    const tools: DevCatalogTool[] = [];

    for (const model of models) {
        for (const command of model.commands) {
            tools.push(buildTool(command.name, command, prefix, model.name, config.mode));
        }
        for (const query of model.queries) {
            tools.push(buildTool(query.name, query, prefix, model.name, config.mode));
        }
    }
    return tools;
}

function emitProductTools(models: ModuleModel[], pathPrefix: string): DevCatalogTool[] {
    const tools: DevCatalogTool[] = [];
    const owners = new Map<string, string>();
    for (const model of models) {
        for (const query of model.queries) {
            const owner = owners.get(query.name);
            if (owner) {
                throw new Error(
                    `metacode.config.json: productMcpCatalog tool "${query.name}" exists in modules "${owner}" and "${model.name}"`
                );
            }
            owners.set(query.name, model.name);
            tools.push(buildProductTool(query, pathPrefix, model.name));
        }
    }
    return tools;
}

function buildProductTool(query: Query, pathPrefix: string, moduleName: string): DevCatalogTool {
    const properties: Record<string, JsonSchemaProp> = {};
    const required: string[] = [];
    const bindingParams: Record<string, { in: 'body' }> = {};
    for (const param of query.params) {
        properties[param.name] = jsonSchemaFromExpr(param.type);
        if (!param.optional) {
            required.push(param.name);
        }
        bindingParams[param.name] = { in: 'body' };
    }
    return {
        toolName: query.name,
        title: query.title ?? `${moduleName}.${query.name}`,
        description: query.description ?? `Query ${moduleName}/${query.name}.`,
        annotations: { readOnlyHint: true, openWorldHint: false },
        inputSchema: {
            type: 'object',
            properties,
            required,
            additionalProperties: false
        },
        binding: {
            kind: 'http',
            method: 'POST',
            path: `${pathPrefix}/${moduleName}/${query.name}`,
            params: bindingParams
        }
    };
}

function buildTool(
    op: string,
    operation: Command | Query,
    pathPrefix: string,
    moduleName: string,
    mode: McpCatalogMode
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

    if (mode === 'simulation') {
        for (const step of operation.steps) {
            if (!isAssignStep(step) || !step.gateway) {
                continue;
            }
            properties[step.bagName] = {
                ...jsonSchemaFromExpr(step.bagType),
                description: `Required gateway stub for ${step.gateway.$refText} (simulation)`
            };
            required.push(step.bagName);
            bindingParams[step.bagName] = { in: 'body' };
        }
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

    const prefix = mode === 'dev' ? 'dev' : 'sim';
    const label = mode === 'dev' ? 'Dev' : 'Sim';
    const description =
        mode === 'dev'
            ? `Dev execute ${moduleName}/${op}. Pass params, pins, and optional id/timestamp/credential in the body.`
            : `Simulated execute ${moduleName}/${op}. Pass params, pins, required gateway stubs, and optional id/timestamp/credential. Server must run with METACODE_SIMULATION=1.`;

    return {
        toolName: `${prefix}_${moduleName}_${op}`,
        title: `${label}: ${moduleName}.${op}`,
        description,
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
