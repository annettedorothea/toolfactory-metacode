import type { Command, Pin, Query } from '../generated/ast.js';
import { isAssignStep } from '../generated/ast.js';
import { jsonSchemaFromExpr, type JsonSchema } from './json-schema.js';
import type { ModuleModel } from './module-model.js';

export type DevMcpExtraTool = {
    module: string;
    op: string;
    description?: string;
};

export type DevMcpCatalogConfig = {
    pathPrefix: string;
    modules: string[];
    out: string;
    extraTools?: DevMcpExtraTool[];
};

export type DevCatalogTool = {
    toolName: string;
    title: string;
    description: string;
    inputSchema: {
        type: 'object';
        properties: Record<string, JsonSchema>;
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

const flatNamed = { namedTypes: 'object' as const };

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
        throw new Error(
            'metacode.config.json: devMcpCatalog.modules must be a non-empty string array'
        );
    }
    const extraTools = parseExtraTools(cfg.extraTools, cfg.modules as string[]);
    return {
        pathPrefix: cfg.pathPrefix,
        modules: cfg.modules as string[],
        out: cfg.out,
        ...(extraTools.length > 0 ? { extraTools } : {})
    };
}

function parseExtraTools(raw: unknown, modules: string[]): DevMcpExtraTool[] {
    if (raw === undefined) {
        return [];
    }
    if (!Array.isArray(raw)) {
        throw new Error('metacode.config.json: devMcpCatalog.extraTools must be an array');
    }
    const moduleSet = new Set(modules);
    return raw.map((entry, index) => {
        if (entry === null || typeof entry !== 'object' || Array.isArray(entry)) {
            throw new Error(
                `metacode.config.json: devMcpCatalog.extraTools[${index}] must be an object`
            );
        }
        const item = entry as Record<string, unknown>;
        if (typeof item.module !== 'string' || item.module.length === 0) {
            throw new Error(
                `metacode.config.json: devMcpCatalog.extraTools[${index}].module must be a non-empty string`
            );
        }
        if (typeof item.op !== 'string' || item.op.length === 0) {
            throw new Error(
                `metacode.config.json: devMcpCatalog.extraTools[${index}].op must be a non-empty string`
            );
        }
        if (!moduleSet.has(item.module)) {
            throw new Error(
                `metacode.config.json: devMcpCatalog.extraTools[${index}].module "${item.module}" is not in modules`
            );
        }
        if (item.description !== undefined && typeof item.description !== 'string') {
            throw new Error(
                `metacode.config.json: devMcpCatalog.extraTools[${index}].description must be a string`
            );
        }
        const tool: DevMcpExtraTool = { module: item.module, op: item.op };
        if (typeof item.description === 'string' && item.description.length > 0) {
            tool.description = item.description;
        }
        return tool;
    });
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

    const domainOps = new Set(
        models.flatMap((model) => [
            ...model.commands.map((command) => `${model.name}/${command.name}`),
            ...model.queries.map((query) => `${model.name}/${query.name}`)
        ])
    );
    for (const extra of config.extraTools ?? []) {
        const key = `${extra.module}/${extra.op}`;
        if (domainOps.has(key)) {
            throw new Error(
                `metacode.config.json: devMcpCatalog.extraTools ${key} collides with a command or query`
            );
        }
        tools.push(buildExtraTool(extra, prefix));
    }
    return tools;
}

function buildExtraTool(extra: DevMcpExtraTool, pathPrefix: string): DevCatalogTool {
    const properties: Record<string, JsonSchema> = {
        id: {
            type: 'string',
            description: 'Optional journal id of this call. Omit it and the server assigns one.'
        },
        timestamp: {
            type: 'string',
            description: 'Optional call timestamp. Omit it and the server assigns one.'
        },
        credential: {
            type: 'string',
            description: 'Optional opaque credential for this call (adapter/transport).'
        }
    };
    const bindingParams: Record<string, { in: 'body' }> = {
        id: { in: 'body' },
        timestamp: { in: 'body' },
        credential: { in: 'body' }
    };
    return {
        toolName: `dev_${extra.module}_${extra.op}`,
        title: `Dev: ${extra.module}.${extra.op}`,
        description:
            extra.description ??
            `Dev execute ${extra.module}/${extra.op}. Adapter operation, not a domain command. Optional id/timestamp/credential in the body.`,
        inputSchema: {
            type: 'object',
            properties,
            required: [],
            additionalProperties: false
        },
        auth: 'public',
        binding: {
            kind: 'http',
            method: 'POST',
            path: `${pathPrefix}/${extra.module}/${extra.op}`,
            params: bindingParams
        }
    };
}

function buildTool(
    op: string,
    operation: Command | Query,
    pathPrefix: string,
    moduleName: string
): DevCatalogTool {
    const properties: Record<string, JsonSchema> = {};
    const required: string[] = [];
    const bindingParams: Record<string, { in: 'body' }> = {};

    for (const param of operation.params) {
        properties[param.name] = jsonSchemaFromExpr(param.type, flatNamed);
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
            ...jsonSchemaFromExpr(step.bagType, flatNamed),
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

function jsonSchemaFromPin(pin: Pin): JsonSchema {
    if (pin.kind === 'Uuid') {
        return { type: 'string' };
    }
    if (pin.type) {
        return jsonSchemaFromExpr(pin.type, flatNamed);
    }
    return { type: 'string' };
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
