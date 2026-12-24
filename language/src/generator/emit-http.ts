import type { Field } from '../generated/ast.js';
import { isPrimitive } from '../generated/ast.js';
import type { ApiModel, ResolvedHttpOperation } from '../api-model.js';
import { pathHasTemplate } from '../api-model.js';

export function emitProductHttp(model: ApiModel): string {
    const modules = [
        ...new Set(model.operations.flatMap((op) => (op.maps ? [op.maps.module] : [])))
    ];
    const imports = modules
        .map((name) => `import type { ${pascal(name)}Api } from '../${name}/${name}Api.js';`)
        .join('\n');
    const apiFields = modules.map((name) => `    ${name}: ${pascal(name)}Api;`).join('\n');
    const templated = model.operations.some((operation) => pathHasTemplate(operation.httpPath));
    const dispatch = templated ? emitTemplateDispatch(model) : emitExactDispatch(model);
    const helpers = templated ? `\n${PATH_MATCH_HELPERS}` : '';

    return `import type http from 'node:http';
${imports}
import { callOptions, readJsonBody, sendEmpty, sendJson } from '../../adapters/http/httpKit.js';

export type ProductHttpApis = {
${apiFields}
};

type ProductHttpCtx = {
    apis: ProductHttpApis;
    req: http.IncomingMessage;
    res: http.ServerResponse;
    url: URL;
};

${dispatch}${helpers}`;
}

function emitExactDispatch(model: ApiModel): string {
    const cases = model.operations.map((operation) => emitDispatchCase(operation)).join('\n');
    return `export async function handleProductHttp(ctx: ProductHttpCtx & { method: string; pathname: string }): Promise<boolean> {
    switch (\`\${ctx.method} \${ctx.pathname}\`) {
${cases}
        default:
            return false;
    }
}
`;
}

function emitTemplateDispatch(model: ApiModel): string {
    const ordered = [
        ...model.operations.filter((operation) => !pathHasTemplate(operation.httpPath)),
        ...model.operations.filter((operation) => pathHasTemplate(operation.httpPath))
    ];
    const branches = ordered.map((operation) => emitDispatchBranch(operation)).join('\n');
    return `export async function handleProductHttp(ctx: ProductHttpCtx & { method: string; pathname: string }): Promise<boolean> {
${branches}
    return false;
}
`;
}

function emitDispatchCase(operation: ResolvedHttpOperation): string {
    const maps = operation.maps;
    if (!maps || !operation.domain) {
        return `        case ${JSON.stringify(routeId(operation))}:
            return true;`;
    }
    return `        case ${JSON.stringify(routeId(operation))}: {
${emitHandlerBody(operation, '            ')}
            return true;
        }`;
}

function emitDispatchBranch(operation: ResolvedHttpOperation): string {
    if (!pathHasTemplate(operation.httpPath)) {
        const maps = operation.maps;
        if (!maps || !operation.domain) {
            return `    if (\`\${ctx.method} \${ctx.pathname}\` === ${JSON.stringify(routeId(operation))}) {
        return true;
    }`;
        }
        return `    if (\`\${ctx.method} \${ctx.pathname}\` === ${JSON.stringify(routeId(operation))}) {
${emitHandlerBody(operation, '        ')}
        return true;
    }`;
    }
    const maps = operation.maps;
    const match = `matchProductPath(ctx.pathname, ${JSON.stringify(operation.httpPath)})`;
    if (!maps || !operation.domain) {
        return `    if (ctx.method === ${JSON.stringify(operation.method)} && ${match}) {
        return true;
    }`;
    }
    return `    {
        const pathParams = ${match};
        if (ctx.method === ${JSON.stringify(operation.method)} && pathParams) {
${emitHandlerBody(operation, '            ')}
            return true;
        }
    }`;
}

function emitHandlerBody(operation: ResolvedHttpOperation, indent: string): string {
    const maps = operation.maps!;
    const lines: string[] = [];
    const bodyParams = operation.params.filter((param) => param.location === 'body');
    if (bodyParams.length > 0) {
        lines.push(
            `${indent}const parsed = await readJsonBody<Record<string, unknown>>(ctx.req, ctx.res);`
        );
        lines.push(`${indent}if (!parsed.ok) {`);
        lines.push(`${indent}    return true;`);
        lines.push(`${indent}}`);
    }
    const assignments: string[] = [];
    for (const param of operation.params) {
        const field = operation.domain?.params.find((entry) => entry.name === param.name);
        if (param.location === 'path') {
            assignments.push(`${indent}    ${param.name}: ${emitPathValue(param, field)}`);
        } else if (param.location === 'query') {
            assignments.push(`${indent}    ${param.name}: ${emitQueryValue(param, field)}`);
        } else {
            assignments.push(
                `${indent}    ${param.name}: parsed.body[${JSON.stringify(param.name)}]`
            );
        }
    }
    const paramsLiteral =
        assignments.length === 0 ? '{}' : `{\n${assignments.join(',\n')}\n${indent}}`;
    const call = `ctx.apis.${maps.module}.${maps.operation}(${paramsLiteral} as Parameters<ProductHttpApis[${JSON.stringify(maps.module)}][${JSON.stringify(maps.operation)}]>[0], callOptions(ctx.req))`;
    if (operation.domain!.hasReturn) {
        lines.push(`${indent}const result = await ${call};`);
        lines.push(`${indent}sendJson(ctx.res, 200, result);`);
    } else {
        lines.push(`${indent}await ${call};`);
        lines.push(`${indent}sendEmpty(ctx.res);`);
    }
    return lines.join('\n');
}

function emitQueryValue(
    param: { name: string; optional: boolean },
    field: Field | undefined
): string {
    const read = `ctx.url.searchParams.get(${JSON.stringify(param.name)})`;
    return emitScalarValue(read, param.optional, field, 'query');
}

function emitPathValue(param: { name: string }, field: Field | undefined): string {
    const read = `pathParams[${JSON.stringify(param.name)}]`;
    return emitScalarValue(read, false, field, 'path');
}

function emitScalarValue(
    read: string,
    optional: boolean,
    field: Field | undefined,
    source: 'query' | 'path'
): string {
    const kind =
        field && field.type.arrays.length === 0 && isPrimitive(field.type.primary)
            ? field.type.primary.kind
            : 'String';
    if (kind === 'Boolean') {
        if (source === 'query') {
            return optional
                ? `${read} == null ? undefined : ${read} === 'true'`
                : `${read} === 'true'`;
        }
        return `${read} === 'true'`;
    }
    if (kind === 'Integer' || kind === 'Float') {
        if (source === 'query') {
            return optional
                ? `${read} == null ? undefined : Number(${read})`
                : `Number(${read} ?? '')`;
        }
        return `Number(${read} ?? '')`;
    }
    if (source === 'query') {
        return optional ? `${read} ?? undefined` : `${read} ?? ''`;
    }
    return `${read} ?? ''`;
}

function routeId(operation: ResolvedHttpOperation): string {
    return `${operation.method} ${operation.httpPath}`;
}

function pascal(name: string): string {
    return name.length === 0 ? name : name[0]!.toUpperCase() + name.slice(1);
}

const PATH_MATCH_HELPERS = `function matchProductPath(pathname: string, template: string): Record<string, string> | undefined {
    const pathSegs = splitProductPath(pathname);
    const tmplSegs = splitProductPath(template);
    if (pathSegs.length !== tmplSegs.length) {
        return undefined;
    }
    const params: Record<string, string> = {};
    for (let i = 0; i < tmplSegs.length; i++) {
        const expected = tmplSegs[i]!;
        const actual = pathSegs[i]!;
        const placeholder = /^\\{([A-Za-z_][A-Za-z0-9_]*)\\}$/.exec(expected);
        if (placeholder) {
            if (actual.length === 0) {
                return undefined;
            }
            try {
                params[placeholder[1]!] = decodeURIComponent(actual);
            } catch {
                return undefined;
            }
            continue;
        }
        if (expected !== actual) {
            return undefined;
        }
    }
    return params;
}

function splitProductPath(path: string): string[] {
    const trimmed = path.startsWith('/') ? path.slice(1) : path;
    if (trimmed.length === 0) {
        return [];
    }
    return trimmed.split('/');
}
`;
