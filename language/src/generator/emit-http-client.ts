import type { Field, MetacodeFile, TypeDecl } from '../generated/ast.js';
import { isQuery, isTypeDecl } from '../generated/ast.js';
import type { ApiModel, ResolvedHttpOperation } from '../api-model.js';
import { indexModules } from '../api-model.js';
import { collectNamedTypeRefs, pascal, tsTypeBody, tsTypeFromExpr } from './ts-type.js';

export function emitProductClient(model: ApiModel, modules: MetacodeFile[]): string {
    const typeDecls = collectClientTypes(model, modules);
    const typeLines = typeDecls.flatMap((decl) => emitNamedType(decl));
    const methods = model.operations
        .filter((operation) => operation.maps && operation.domain)
        .map((operation) => emitClientMethod(operation));
    const impls = model.operations
        .filter((operation) => operation.maps && operation.domain)
        .map((operation) => emitClientImpl(operation));

    return [
        typeLines.join('\n'),
        'export class ProductHttpError extends Error {',
        '    readonly status: number;',
        '',
        '    constructor(status: number, message: string) {',
        '        super(message);',
        "        this.name = 'ProductHttpError';",
        '        this.status = status;',
        '    }',
        '}',
        '',
        'export type ProductClientOptions = {',
        '    baseUrl?: string;',
        '    credential?: string;',
        '    fetch?: typeof fetch;',
        '};',
        '',
        'export type ProductClient = {',
        methods.join('\n'),
        '};',
        '',
        'export function createProductClient(options: ProductClientOptions = {}): ProductClient {',
        "    const baseUrl = options.baseUrl ?? '';",
        '    const doFetch = options.fetch ?? fetch;',
        '',
        '    async function request<T>(',
        '        method: string,',
        '        httpPath: string,',
        '        init: {',
        '            query?: Record<string, string | undefined>;',
        '            body?: Record<string, unknown>;',
        '            authBearer?: boolean;',
        '            parseJson: boolean;',
        '        }',
        '    ): Promise<T> {',
        '        const url = requestUrl(baseUrl, httpPath, init.query);',
        '        const headers: Record<string, string> = {};',
        '        if (init.body !== undefined) {',
        "            headers['content-type'] = 'application/json';",
        '        }',
        '        if (init.authBearer && options.credential !== undefined && options.credential.length > 0) {',
        '            headers.authorization = `Bearer ${options.credential}`;',
        '        }',
        '        const res = await doFetch(url, {',
        '            method,',
        '            headers,',
        '            body: init.body === undefined ? undefined : JSON.stringify(init.body)',
        '        });',
        '        if (!res.ok) {',
        '            const text = (await res.text()).trim();',
        '            throw new ProductHttpError(res.status, text.length > 0 ? text : res.statusText);',
        '        }',
        '        if (!init.parseJson) {',
        '            return undefined as T;',
        '        }',
        '        return (await res.json()) as T;',
        '    }',
        '',
        '    return {',
        impls.join(',\n'),
        '    };',
        '}',
        '',
        'function requestUrl(',
        '    baseUrl: string,',
        '    httpPath: string,',
        '    query: Record<string, string | undefined> | undefined',
        '): string {',
        '    const path = `${trimSlash(baseUrl)}${httpPath}`;',
        '    if (!query) {',
        '        return path;',
        '    }',
        '    const params = new URLSearchParams();',
        '    for (const [name, value] of Object.entries(query)) {',
        '        if (value !== undefined) {',
        '            params.set(name, value);',
        '        }',
        '    }',
        '    const encoded = params.toString();',
        '    return encoded.length > 0 ? `${path}?${encoded}` : path;',
        '}',
        '',
        'function trimSlash(baseUrl: string): string {',
        "    return baseUrl.endsWith('/') ? baseUrl.slice(0, -1) : baseUrl;",
        '}',
        ''
    ].join('\n');
}

function emitNamedType(decl: TypeDecl): string[] {
    const lines = [`export type ${decl.name} = {`];
    for (const field of decl.fields) {
        lines.push(
            `    ${field.name}${field.optional ? '?' : ''}: ${tsTypeFromExpr(field.type, decl.$container.name)}`
        );
    }
    lines.push('};', '');
    return lines;
}

function emitClientMethod(operation: ResolvedHttpOperation): string {
    const name = clientMethodName(operation);
    return `    ${name}(${paramsSignature(operation)}): Promise<${returnTs(operation)}>;`;
}

function emitClientImpl(operation: ResolvedHttpOperation): string {
    const name = clientMethodName(operation);
    const signature = paramsSignature(operation);
    const callArgs = signature.length === 0 ? '' : 'params';
    const returnType = returnTs(operation);
    const parseJson = operation.domain!.hasReturn;
    const lines: string[] = [];
    lines.push(
        `        async ${name}(${callArgs === '' ? '' : signature}): Promise<${returnType}> {`
    );
    const initParts = [`parseJson: ${parseJson}`];
    if (operation.authBearer) {
        initParts.push('authBearer: true');
    }
    const queryParams = operation.params.filter((param) => param.location === 'query');
    if (queryParams.length > 0) {
        const entries = queryParams.map((param) => {
            const read = `params.${param.name}`;
            return param.optional
                ? `${param.name}: ${read} === undefined ? undefined : String(${read})`
                : `${param.name}: String(${read})`;
        });
        initParts.push(`query: { ${entries.join(', ')} }`);
    }
    const bodyParams = operation.params.filter((param) => param.location === 'body');
    if (bodyParams.length > 0) {
        lines.push('            const body: Record<string, unknown> = {};');
        for (const param of bodyParams) {
            if (param.optional) {
                lines.push(`            if (params.${param.name} !== undefined) {`);
                lines.push(
                    `                body[${JSON.stringify(param.name)}] = params.${param.name};`
                );
                lines.push('            }');
            } else {
                lines.push(
                    `            body[${JSON.stringify(param.name)}] = params.${param.name};`
                );
            }
        }
        initParts.push('body');
    }
    const pathParams = operation.params.filter((param) => param.location === 'path');
    let pathExpr = JSON.stringify(operation.httpPath);
    if (pathParams.length > 0) {
        lines.push(`            let httpPath = ${JSON.stringify(operation.httpPath)};`);
        for (const param of pathParams) {
            lines.push(
                `            httpPath = httpPath.replace(${JSON.stringify(`{${param.name}}`)}, encodeURIComponent(String(params.${param.name})));`
            );
        }
        pathExpr = 'httpPath';
    }
    const requestCall = parseJson
        ? `return request<${returnType}>(${JSON.stringify(operation.method)}, ${pathExpr}, { ${initParts.join(', ')} });`
        : `await request<void>(${JSON.stringify(operation.method)}, ${pathExpr}, { ${initParts.join(', ')} });`;
    lines.push(`            ${requestCall}`);
    lines.push('        }');
    return lines.join('\n');
}

function clientMethodName(operation: ResolvedHttpOperation): string {
    const maps = operation.maps!;
    return `${maps.module}${pascal(maps.operation)}`;
}

function paramsSignature(operation: ResolvedHttpOperation): string {
    const fields = httpFields(operation);
    if (fields.length === 0) {
        return '';
    }
    const inner = fields
        .map((field) => `${field.name}${field.optional ? '?' : ''}: ${field.ts}`)
        .join('; ');
    return `params: { ${inner} }`;
}

function httpFields(
    operation: ResolvedHttpOperation
): Array<{ name: string; optional: boolean; ts: string }> {
    const domainParams = operation.domain?.params ?? [];
    const home = operation.domain?.module.name;
    return operation.params.map((param) => {
        const field = domainParams.find((entry) => entry.name === param.name);
        return {
            name: param.name,
            optional: param.optional || Boolean(field?.optional),
            ts: field ? tsTypeFromExpr(field.type, home) : 'string'
        };
    });
}

function returnTs(operation: ResolvedHttpOperation): string {
    const domain = operation.domain;
    if (!domain?.hasReturn) {
        return 'void';
    }
    if (isQuery(domain.ast)) {
        return tsTypeBody(domain.ast.returnType, domain.module.name);
    }
    if (domain.ast.returnType) {
        return tsTypeFromExpr(domain.ast.returnType, domain.module.name);
    }
    return 'void';
}

function collectClientTypes(model: ApiModel, modules: MetacodeFile[]): TypeDecl[] {
    const byName = indexModules(modules);
    const needed: TypeDecl[] = [];
    const seen = new Set<string>();

    const visit = (module: MetacodeFile, typeName: string): void => {
        const key = `${module.name}.${typeName}`;
        if (seen.has(key)) {
            return;
        }
        seen.add(key);
        const decl = module.members.find(
            (member): member is TypeDecl => isTypeDecl(member) && member.name === typeName
        );
        if (!decl) {
            return;
        }
        needed.push(decl);
        for (const field of decl.fields) {
            for (const ref of collectNamedTypeRefs(field.type, module.name)) {
                visit(byName.get(ref.moduleName) ?? module, ref.typeName);
            }
        }
    };

    for (const operation of model.operations) {
        const domain = operation.domain;
        if (!domain) {
            continue;
        }
        for (const param of domain.params) {
            visitField(param, domain.module);
        }
        if (isQuery(domain.ast)) {
            for (const field of domain.ast.returnType.fields) {
                visitField(field, domain.module);
            }
        } else if (domain.ast.returnType) {
            for (const ref of collectNamedTypeRefs(domain.ast.returnType, domain.module.name)) {
                visit(byName.get(ref.moduleName) ?? domain.module, ref.typeName);
            }
        }
    }

    return needed;

    function visitField(field: Field, module: MetacodeFile): void {
        for (const ref of collectNamedTypeRefs(field.type, module.name)) {
            visit(byName.get(ref.moduleName) ?? module, ref.typeName);
        }
    }
}
