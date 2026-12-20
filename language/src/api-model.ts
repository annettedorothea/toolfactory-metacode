import type { Reference } from 'langium';
import {
    type ApiFile,
    type Command,
    type Field,
    type HttpOperation,
    type MetacodeFile,
    type Query,
    isAuthClause,
    isCommand,
    isDescriptionClause,
    isMapsClause,
    isParamsBlock,
    isQuery,
    isSummaryClause
} from './generated/ast.js';
import { apiString } from './api-text.js';

export const CALL_ID_QUERY = 'uuid';

export type DomainOperation = {
    kind: 'command' | 'query';
    name: string;
    params: Field[];
    hasReturn: boolean;
    module: MetacodeFile;
    ast: Command | Query;
};

export type HttpParam = {
    location: 'query' | 'path' | 'body';
    name: string;
    optional: boolean;
    node: HttpOperation['members'][number];
};

export type ResolvedHttpOperation = {
    ast: HttpOperation;
    method: string;
    path: string;
    httpPath: string;
    maps?: { module: string; operation: string; clause: HttpOperation['members'][number] };
    domain?: DomainOperation;
    params: HttpParam[];
    authBearer: boolean;
    summary?: string;
    description?: string;
};

export type ApiModel = {
    file: ApiFile;
    base: string;
    openapi?: string;
    title: string;
    version: string;
    imports: string[];
    operations: ResolvedHttpOperation[];
};

export function joinHttpPath(base: string, path: string): string {
    const left = base.endsWith('/') ? base.slice(0, -1) : base;
    const right = path.startsWith('/') ? path : `/${path}`;
    if (left.length === 0) {
        return right;
    }
    return `${left}${right}`;
}

export function findDomainOperation(
    module: MetacodeFile,
    name: string
): DomainOperation | undefined {
    for (const member of module.members) {
        if (isCommand(member) && member.name === name) {
            return {
                kind: 'command',
                name,
                params: member.params,
                hasReturn: member.returnType !== undefined,
                module,
                ast: member
            };
        }
        if (isQuery(member) && member.name === name) {
            return {
                kind: 'query',
                name,
                params: member.params,
                hasReturn: true,
                module,
                ast: member
            };
        }
    }
    return undefined;
}

export function moduleHasName(module: MetacodeFile, name: string): boolean {
    return module.members.some((member) => 'name' in member && member.name === name);
}

export function indexModules(modules: MetacodeFile[]): Map<string, MetacodeFile> {
    const map = new Map<string, MetacodeFile>();
    for (const module of modules) {
        map.set(module.name, module);
    }
    return map;
}

export function collectHttpParams(operation: HttpOperation): HttpParam[] {
    const params: HttpParam[] = [];
    for (const member of operation.members) {
        if (!isParamsBlock(member)) {
            continue;
        }
        for (const decl of member.params) {
            for (const name of decl.names) {
                params.push({
                    location: decl.location,
                    name: name.name,
                    optional: Boolean(name.optional),
                    node: member
                });
            }
        }
    }
    return params;
}

export function resolveApiModel(file: ApiFile, modules: MetacodeFile[]): ApiModel {
    const byName = indexModules(modules);
    const info = new Map<string, string>();
    for (const field of file.info?.fields ?? []) {
        info.set(field.name, apiString(field.value) ?? '');
    }
    const base = apiString(file.base) ?? '';
    const operations: ResolvedHttpOperation[] = [];

    for (const operation of file.operations) {
        const maps = operation.members.find(isMapsClause);
        const summary = operation.members.find(isSummaryClause);
        const description = operation.members.find(isDescriptionClause);
        const resolved: ResolvedHttpOperation = {
            ast: operation,
            method: operation.method,
            path: apiString(operation.path) ?? operation.path,
            httpPath: joinHttpPath(base, apiString(operation.path) ?? operation.path),
            params: collectHttpParams(operation),
            authBearer: operation.members.some(isAuthClause),
            summary: summary ? apiString(summary.summary) : undefined,
            description: description ? apiString(description.description) : undefined
        };
        if (maps) {
            const moduleName = apiModuleName(maps.module);
            resolved.maps = { module: moduleName, operation: maps.operation, clause: maps };
            const module = byName.get(moduleName);
            if (module) {
                resolved.domain = findDomainOperation(module, maps.operation);
            }
        }
        operations.push(resolved);
    }

    return {
        file,
        base,
        openapi: apiString(file.openapi),
        title: info.get('title') ?? 'API',
        version: info.get('version') ?? '0.0.0',
        imports: file.imports.map((entry) => apiModuleName(entry.module)),
        operations
    };
}

export function domainParamsOf(operation: ResolvedHttpOperation): Field[] {
    return operation.domain?.params ?? [];
}

export function isCallIdParam(param: HttpParam): boolean {
    return param.location === 'query' && param.name === CALL_ID_QUERY;
}

export function apiModuleName(module: Reference<MetacodeFile> | undefined): string {
    return module?.ref?.name ?? module?.$refText ?? '';
}
