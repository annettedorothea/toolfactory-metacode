import { type ValidationAcceptor, type ValidationChecks } from 'langium';
import {
    type ApiFile,
    type HttpOperation,
    type MetacodeAstType,
    isAuthClause,
    isDescriptionClause,
    isMapsClause,
    isParamsBlock,
    isSummaryClause,
    isTypeDecl
} from './generated/ast.js';
import type { MetacodeApiServices } from './metacode-module.js';
import {
    CALL_ID_QUERY,
    apiModuleName,
    collectHttpParams,
    findDomainOperation,
    isCallIdParam,
    moduleHasName
} from './api-model.js';
import { apiString } from './api-text.js';
import { loadSiblingModules } from './api-workspace.js';

const INFO_FIELDS = new Set(['title', 'version']);

export function registerApiValidationChecks(services: MetacodeApiServices): void {
    const registry = services.validation.ValidationRegistry;
    const validator = services.validation.ApiValidator;
    const checks: ValidationChecks<MetacodeAstType> = {
        ApiFile: validator.checkApiFile,
        HttpOperation: validator.checkHttpOperation
    };
    registry.register(checks, validator);
}

export class ApiValidator {
    constructor(private readonly services: MetacodeApiServices) {}

    checkApiFile = async (file: ApiFile, accept: ValidationAcceptor): Promise<void> => {
        const modules = await loadSiblingModules(file, this.services.shared);
        const imported = new Set<string>();
        for (const entry of file.imports) {
            const moduleName = apiModuleName(entry.module);
            if (imported.has(moduleName)) {
                accept('error', `Duplicate import '${moduleName}'.`, {
                    node: entry,
                    property: 'module'
                });
            }
            imported.add(moduleName);
            if (!modules.has(moduleName) && !entry.module.ref) {
                accept('error', `Unknown module '${moduleName}'.`, {
                    node: entry,
                    property: 'module'
                });
            }
        }

        const seenInfo = new Set<string>();
        for (const field of file.info?.fields ?? []) {
            if (!INFO_FIELDS.has(field.name)) {
                accept('error', `Unknown info field '${field.name}'.`, {
                    node: field,
                    property: 'name'
                });
            }
            if (seenInfo.has(field.name)) {
                accept('error', `Duplicate info field '${field.name}'.`, {
                    node: field,
                    property: 'name'
                });
            }
            seenInfo.add(field.name);
        }

        if (file.operations.length === 0) {
            accept('error', 'API file must declare at least one HTTP operation.', { node: file });
        }

        const seenRoutes = new Map<string, HttpOperation>();
        for (const operation of file.operations) {
            const method = operation.method;
            const routePath = apiString(operation.path) ?? operation.path;
            const key = `${method} ${routePath}`;
            const previous = seenRoutes.get(key);
            if (previous) {
                accept('error', `Duplicate operation ${key}.`, {
                    node: operation,
                    property: 'path'
                });
            } else {
                seenRoutes.set(key, operation);
            }
        }
    };

    checkHttpOperation = async (
        operation: HttpOperation,
        accept: ValidationAcceptor
    ): Promise<void> => {
        const file = operation.$container;
        const modules = await loadSiblingModules(file, this.services.shared);
        const imported = new Set(file.imports.map((entry) => apiModuleName(entry.module)));

        const maps = operation.members.filter(isMapsClause);
        const paramsBlocks = operation.members.filter(isParamsBlock);
        const summaries = operation.members.filter(isSummaryClause);
        const descriptions = operation.members.filter(isDescriptionClause);
        const auths = operation.members.filter(isAuthClause);

        if (maps.length === 0) {
            accept('error', 'Operation must declare maps.', { node: operation });
        }
        if (maps.length > 1) {
            accept('error', 'Operation must declare maps once.', { node: maps[1]! });
        }
        if (paramsBlocks.length > 1) {
            accept('error', 'Operation must declare params once.', { node: paramsBlocks[1]! });
        }
        if (summaries.length > 1) {
            accept('error', 'Operation must declare summary once.', { node: summaries[1]! });
        }
        if (descriptions.length > 1) {
            accept('error', 'Operation must declare description once.', {
                node: descriptions[1]!
            });
        }
        if (auths.length > 1) {
            accept('error', 'Operation must declare auth once.', { node: auths[1]! });
        }

        const mapsClause = maps[0];
        if (!mapsClause) {
            return;
        }
        const mapsModule = apiModuleName(mapsClause.module);
        if (!imported.has(mapsModule)) {
            accept('error', `Module '${mapsModule}' is not imported.`, {
                node: mapsClause,
                property: 'module'
            });
        }
        const module = mapsClause.module.ref ?? modules.get(mapsModule);
        if (!module) {
            return;
        }
        const domain = findDomainOperation(module, mapsClause.operation);
        if (!domain) {
            const kind = moduleHasName(module, mapsClause.operation)
                ? module.members.find(
                      (member) => isTypeDecl(member) && member.name === mapsClause.operation
                  )
                    ? 'type'
                    : 'name'
                : 'operation';
            accept(
                'error',
                kind === 'type'
                    ? `Cannot map type '${mapsModule}.${mapsClause.operation}'.`
                    : `Unknown operation '${mapsModule}.${mapsClause.operation}'.`,
                { node: mapsClause, property: 'operation' }
            );
            return;
        }

        const params = collectHttpParams(operation);
        const seenParams = new Set<string>();
        const declaredDomain = new Map<string, (typeof params)[number]>();
        for (const param of params) {
            const key = `${param.location}:${param.name}`;
            if (seenParams.has(key) || declaredDomain.has(param.name)) {
                accept('error', `Duplicate param '${param.name}'.`, { node: operation });
            }
            seenParams.add(key);
            if (isCallIdParam(param)) {
                if (!param.optional) {
                    accept('error', `Call id '${CALL_ID_QUERY}' must be optional.`, {
                        node: operation
                    });
                }
                continue;
            }
            declaredDomain.set(param.name, param);
        }

        if (
            (operation.method === 'GET' || operation.method === 'DELETE') &&
            params.some((p) => p.location === 'body')
        ) {
            accept('error', `${operation.method} operations cannot declare body params.`, {
                node: operation
            });
        }
        if (
            params.some((p) => p.location === 'path') ||
            /\{[^}]+\}/.test(apiString(operation.path) ?? '')
        ) {
            accept('error', 'Path params are not supported yet.', {
                node: operation,
                property: 'path'
            });
        }

        for (const field of domain.params) {
            const declared = declaredDomain.get(field.name);
            if (!declared) {
                accept(
                    'error',
                    `Missing param '${field.name}' for ${mapsModule}.${mapsClause.operation}.`,
                    {
                        node: mapsClause
                    }
                );
                continue;
            }
            if (Boolean(field.optional) !== declared.optional) {
                accept(
                    'error',
                    `Param '${field.name}' optional flag must match ${mapsModule}.${mapsClause.operation}.`,
                    { node: mapsClause }
                );
            }
        }

        for (const [name, param] of declaredDomain) {
            if (!domain.params.some((field) => field.name === name)) {
                accept(
                    'error',
                    `Param '${name}' is not an input of ${mapsModule}.${mapsClause.operation}.`,
                    { node: param.node }
                );
            }
        }
    };
}
