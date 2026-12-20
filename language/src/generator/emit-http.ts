import type { Field } from '../generated/ast.js';
import { isPrimitive } from '../generated/ast.js';
import type { ApiModel, ResolvedHttpOperation } from '../api-model.js';
import { isCallIdParam } from '../api-model.js';

export function emitProductHttp(model: ApiModel): string {
    const modules = [
        ...new Set(model.operations.flatMap((op) => (op.maps ? [op.maps.module] : [])))
    ];
    const imports = modules
        .map((name) => `import type { ${pascal(name)}Api } from '../${name}/${name}Api.js';`)
        .join('\n');
    const apiFields = modules.map((name) => `    ${name}: ${pascal(name)}Api;`).join('\n');

    const cases = model.operations.map((operation) => emitDispatchCase(operation)).join('\n');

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

export async function handleProductHttp(ctx: ProductHttpCtx & { method: string; pathname: string }): Promise<boolean> {
    switch (\`\${ctx.method} \${ctx.pathname}\`) {
${cases}
        default:
            return false;
    }
}
`;
}

function emitDispatchCase(operation: ResolvedHttpOperation): string {
    const maps = operation.maps;
    if (!maps || !operation.domain) {
        return `        case ${JSON.stringify(routeId(operation))}:
            return true;`;
    }
    const lines: string[] = [];
    lines.push(`        case ${JSON.stringify(routeId(operation))}: {`);
    const bodyParams = operation.params.filter((param) => param.location === 'body');
    if (bodyParams.length > 0) {
        lines.push(
            `            const parsed = await readJsonBody<Record<string, unknown>>(ctx.req, ctx.res);`
        );
        lines.push(`            if (!parsed.ok) {`);
        lines.push(`                return true;`);
        lines.push(`            }`);
    }
    const assignments: string[] = [];
    for (const param of operation.params) {
        if (isCallIdParam(param) || param.location === 'path') {
            continue;
        }
        if (param.location === 'query') {
            const field = operation.domain?.params.find((entry) => entry.name === param.name);
            assignments.push(`                ${param.name}: ${emitQueryValue(param, field)}`);
        } else {
            assignments.push(
                `                ${param.name}: parsed.body[${JSON.stringify(param.name)}]`
            );
        }
    }
    const paramsLiteral =
        assignments.length === 0 ? '{}' : `{\n${assignments.join(',\n')}\n            }`;
    const call = `ctx.apis.${maps.module}.${maps.operation}(${paramsLiteral} as Parameters<ProductHttpApis[${JSON.stringify(maps.module)}][${JSON.stringify(maps.operation)}]>[0], callOptions(ctx.url, ctx.req))`;
    if (operation.domain.hasReturn) {
        lines.push(`            const result = await ${call};`);
        lines.push(`            sendJson(ctx.res, 200, result);`);
    } else {
        lines.push(`            await ${call};`);
        lines.push(`            sendEmpty(ctx.res);`);
    }
    lines.push(`            return true;`);
    lines.push(`        }`);
    return lines.join('\n');
}

function emitQueryValue(
    param: { name: string; optional: boolean },
    field: Field | undefined
): string {
    const read = `ctx.url.searchParams.get(${JSON.stringify(param.name)})`;
    const kind =
        field && field.type.arrays.length === 0 && isPrimitive(field.type.primary)
            ? field.type.primary.kind
            : 'String';
    if (kind === 'Boolean') {
        return param.optional
            ? `${read} == null ? undefined : ${read} === 'true'`
            : `${read} === 'true'`;
    }
    if (kind === 'Integer' || kind === 'Float') {
        return param.optional
            ? `${read} == null ? undefined : Number(${read})`
            : `Number(${read} ?? '')`;
    }
    return param.optional ? `${read} ?? undefined` : `${read} ?? ''`;
}

function routeId(operation: ResolvedHttpOperation): string {
    return `${operation.method} ${operation.httpPath}`;
}

function pascal(name: string): string {
    return name.length === 0 ? name : name[0]!.toUpperCase() + name.slice(1);
}
