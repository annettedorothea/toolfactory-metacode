import type { EffectFunction, Operation, Read } from '../generated/ast.js';
import {
    bagFieldsForOperation,
    bagFieldsForRead,
    type ModuleModel,
    outcomeUnion,
    pascal,
    pinMethodName,
    pinTsType,
    tsTypeBody,
    tsTypeFromExpr
} from './module-model.js';

export function emitModuleTypes(model: ModuleModel): string {
    const lines: string[] = [];
    for (const type of model.types) {
        lines.push(`export type ${type.name} = {`);
        for (const field of type.fields) {
            lines.push(
                `    ${field.name}${field.optional ? '?' : ''}: ${tsTypeFromExpr(field.type)}`
            );
        }
        lines.push(`};`, ``);
    }

    lines.push(`/** Auto fields every bag always has. */`);
    lines.push(`export type BagAuto = {`);
    lines.push(`    id: string`);
    lines.push(`    timestamp: string`);
    lines.push(`};`, ``);

    for (const op of model.operations) {
        const bagName = `${pascal(op.name)}Bag`;
        const outcomeName = `${pascal(op.name)}Outcome`;
        const fields = bagFieldsForOperation(op);
        lines.push(`export type ${bagName} = {`);
        for (const f of fields) {
            lines.push(`    ${f.name}${f.optional ? '?' : ''}: ${f.ts}`);
        }
        lines.push(`};`, ``);
        lines.push(`export type ${outcomeName} = ${outcomeUnion(op)};`, ``);
    }

    for (const read of model.reads) {
        const bagName = `${pascal(read.name)}Bag`;
        const fields = bagFieldsForRead(read);
        lines.push(`export type ${bagName} = {`);
        for (const f of fields) {
            lines.push(`    ${f.name}${f.optional ? '?' : ''}: ${f.ts}`);
        }
        lines.push(`};`, ``);
    }

    return lines.join('\n');
}

export function emitModulePorts(model: ModuleModel): string {
    const viewsName = `${model.pascalName}Views`;
    const effectsName = `${model.pascalName}Effects`;
    const lines: string[] = [];

    const namedTypes = model.types.map((t) => t.name);
    if (namedTypes.length > 0) {
        lines.push(`import type { ${namedTypes.join(', ')} } from './${model.name}Types.js';`, ``);
    }

    lines.push(`/** All views are async by default (no DSL flag). */`);
    lines.push(`export interface ${viewsName} {`);
    for (const view of model.views) {
        const params = view.params.map((p) => `${p.name}: ${tsTypeFromExpr(p.type)}`).join(', ');
        lines.push(
            `    ${view.name}(${params}): Promise<${tsTypeFromExpr(view.returnType)}>`
        );
    }
    lines.push(`}`, ``);

    lines.push(`/** All effects are async by default (no DSL flag). */`);
    lines.push(`export interface ${effectsName} {`);
    for (const effect of model.effects) {
        lines.push(`    ${effectMethod(effect)}`);
    }
    lines.push(`}`, ``);

    return lines.join('\n');
}

function effectMethod(effect: EffectFunction): string {
    const ret = effect.returnType
        ? `: Promise<${tsTypeBody(effect.returnType)}>`
        : ': Promise<void>';
    if (effect.params.length === 0) {
        return `${effect.name}()${ret}`;
    }
    const argsType = `{ ${effect.params.map((p) => `${p.name}: ${tsTypeFromExpr(p.type)}`).join('; ')} }`;
    return `${effect.name}(args: ${argsType})${ret}`;
}

export function emitOperationFunctionsInterface(model: ModuleModel, operation: Operation): string {
    const opPascal = pascal(operation.name);
    const viewsName = `${model.pascalName}Views`;
    const bagName = `${opPascal}Bag`;
    const outcomeName = `${opPascal}Outcome`;
    const iface = `${opPascal}Functions`;

    const lines: string[] = [
        `import type { ${viewsName} } from './${model.name}Ports.js';`,
        `import type { ${bagName}, ${outcomeName} } from './${model.name}Types.js';`,
        ``,
        `/** Generated contract for handwritten ${operation.name} logic. */`,
        `export interface ${iface} {`
    ];

    for (const pin of operation.init?.pins ?? []) {
        lines.push(
            `    ${pinMethodName(pin.name)}(bag: ${bagName}, views: ${viewsName}): Promise<${pinTsType(pin)}>`
        );
    }
    lines.push(
        `    choose(bag: ${bagName}, views: ${viewsName}): Promise<${outcomeName}>`
    );
    lines.push(`}`, ``);
    return lines.join('\n');
}

export function emitReadFunctionsInterface(model: ModuleModel, read: Read): string {
    const readPascal = pascal(read.name);
    const viewsName = `${model.pascalName}Views`;
    const bagName = `${readPascal}Bag`;
    const iface = `${readPascal}Functions`;

    const lines: string[] = [
        `import type { ${viewsName} } from './${model.name}Ports.js';`,
        `import type { ${bagName} } from './${model.name}Types.js';`,
        ``,
        `/** Generated contract for handwritten ${read.name} logic. */`,
        `export interface ${iface} {`
    ];

    for (const pin of read.init?.pins ?? []) {
        lines.push(
            `    ${pinMethodName(pin.name)}(bag: ${bagName}, views: ${viewsName}): Promise<${pinTsType(pin)}>`
        );
    }
    lines.push(`    read(bag: ${bagName}, views: ${viewsName}): Promise<void>`);
    lines.push(`}`, ``);
    return lines.join('\n');
}

export function emitOperationOrchestration(model: ModuleModel, operation: Operation): string {
    const opPascal = pascal(operation.name);
    const viewsName = `${model.pascalName}Views`;
    const effectsName = `${model.pascalName}Effects`;
    const bagName = `${opPascal}Bag`;
    const outcomeName = `${opPascal}Outcome`;
    const functionsName = `${operation.name}Functions`;
    const ifaceName = `${opPascal}Functions`;
    const depsName = `${opPascal}Deps`;

    const triggerOps = new Set<string>();
    for (const outcome of operation.choose.outcomes) {
        for (const link of outcome.triggers?.targets ?? []) {
            const target = link.operation.ref?.name ?? link.operation.$refText;
            if (target) {
                triggerOps.add(target);
            }
        }
    }

    const lines: string[] = [
        `import type { Journal } from '../../journal/journal.js';`,
        `import { now } from '../../utils/now.js';`,
        `import { uuid } from '../../utils/uuid.js';`,
        `import { ${functionsName} } from '../../../${model.name}/${functionsName}.js';`,
        `import type { ${effectsName}, ${viewsName} } from '../${model.name}Ports.js';`,
        `import type { ${bagName}, ${outcomeName}${operation.returnType ? `, ${collectReturnTypeImports(operation).join(', ')}` : ''} } from '../${model.name}Types.js';`
    ];

    for (const trigger of triggerOps) {
        lines.push(`import { ${trigger} } from './${trigger}.js';`);
    }

    lines.push(
        ``,
        `const MODULE = '${model.name}';`,
        `const OPERATION = '${operation.name}';`,
        ``,
        `export type ${depsName} = {`,
        `    views: ${viewsName}`,
        `    effects: ${effectsName}`,
        `    journal: Journal`,
        `};`,
        ``
    );

    const paramList = operation.params
        .map((p) => `${p.name}: ${tsTypeFromExpr(p.type)}`)
        .join(', ');
    const returnTs = operation.returnType
        ? `: Promise<${tsTypeBody(operation.returnType)}>`
        : `: Promise<void>`;

    lines.push(`export async function ${operation.name}(`);
    if (operation.params.length > 0) {
        for (const p of operation.params) {
            lines.push(`    ${p.name}: ${tsTypeFromExpr(p.type)},`);
        }
    }
    lines.push(`    deps: ${depsName}`);
    lines.push(`)${returnTs} {`);

    lines.push(`    const bag: ${bagName} = {`);
    lines.push(`        id: uuid(),`);
    lines.push(`        timestamp: now(),`);
    for (const p of operation.params) {
        lines.push(`        ${p.name},`);
    }
    lines.push(`    };`, ``);

    for (const pin of operation.init?.pins ?? []) {
        const method = pinMethodName(pin.name);
        lines.push(`    bag.${pin.name} = await ${functionsName}.${method}(bag, deps.views);`);
    }
    if ((operation.init?.pins.length ?? 0) > 0) {
        lines.push(``);
    }

    lines.push(
        `    await deps.journal.init({`,
        `        module: MODULE,`,
        `        operation: OPERATION,`,
        `        bag: { ...bag }`,
        `    });`,
        ``,
        `    let outcome: ${outcomeName};`,
        `    try {`,
        `        outcome = await ${functionsName}.choose(bag, deps.views);`,
        ``,
        `        await deps.journal.choose({`,
        `            module: MODULE,`,
        `            operation: OPERATION,`,
        `            bag: { ...bag },`,
        `            outcome`,
        `        });`,
        `    } catch (error) {`,
        `        await deps.journal.choose({`,
        `            module: MODULE,`,
        `            operation: OPERATION,`,
        `            bag: { ...bag },`,
        `            error`,
        `        });`,
        `        throw error;`,
        `    }`,
        ``
    );

    for (const outcome of operation.choose.outcomes) {
        lines.push(`    if (outcome === '${outcome.name}') {`);
        for (const call of outcome.effects) {
            const effect = call.effect.ref;
            if (!effect) {
                continue;
            }
            if (effect.params.length === 0) {
                lines.push(`        await deps.effects.${effect.name}();`);
            } else if (effect.returnType) {
                lines.push(
                    `        const ${effect.name}Result = await deps.effects.${effect.name}({`
                );
                for (const param of effect.params) {
                    lines.push(`            ${param.name}: bag.${param.name}!,`);
                }
                lines.push(`        });`);
                for (const field of effect.returnType.fields) {
                    lines.push(`        bag.${field.name} = ${effect.name}Result.${field.name};`);
                }
            } else {
                lines.push(`        await deps.effects.${effect.name}({`);
                for (const param of effect.params) {
                    lines.push(`            ${param.name}: bag.${param.name}!,`);
                }
                lines.push(`        });`);
            }
        }

        lines.push(
            ``,
            `        await deps.journal.effect({`,
            `            module: MODULE,`,
            `            operation: OPERATION,`,
            `            bag: { ...bag },`,
            `            outcome`,
            `        });`,
            ``
        );

        for (const link of outcome.triggers?.targets ?? []) {
            const target = link.operation.ref?.name ?? link.operation.$refText;
            const targetOp = model.operations.find((o) => o.name === target);
            if (!targetOp) {
                continue;
            }
            if (targetOp.params.length === 0) {
                lines.push(`        await ${target}(deps);`);
            } else {
                // Triggers get input from outside — not yet wired; call with bag fields of same name when present.
                const args = targetOp.params.map((p) => `bag.${p.name}!`).join(', ');
                lines.push(`        await ${target}(${args}, deps);`);
            }
        }

        if (operation.returnType) {
            const fields = operation.returnType.fields
                .map((f) => `${f.name}: bag.${f.name}!`)
                .join(', ');
            lines.push(`        return { ${fields} };`);
        } else {
            lines.push(`        return;`);
        }
        lines.push(`    }`, ``);
    }

    lines.push(
        `    const _exhaustive: never = outcome;`,
        `    throw new Error(\`Unhandled outcome '\${_exhaustive}'\`);`,
        `}`,
        ``
    );

    // silence unused if paramList empty warning - paramList was unused variable
    void paramList;
    void ifaceName;

    return lines.join('\n');
}

function collectReturnTypeImports(operation: Operation): string[] {
    const names = new Set<string>();
    if (!operation.returnType) {
        return [];
    }
    for (const field of operation.returnType.fields) {
        const ts = tsTypeFromExpr(field.type);
        // named types without []
        const base = ts.replace(/\[\]/g, '');
        if (/^[A-Z]/.test(base) && base !== 'Record') {
            names.add(base.split(' ')[0]!);
        }
    }
    return [...names];
}

export function emitReadOrchestration(model: ModuleModel, read: Read): string {
    const readPascal = pascal(read.name);
    const viewsName = `${model.pascalName}Views`;
    const bagName = `${readPascal}Bag`;
    const functionsName = `${read.name}Functions`;

    const returnImports = new Set<string>();
    for (const field of read.returnType.fields) {
        const ts = tsTypeFromExpr(field.type).replace(/\[\]/g, '');
        if (/^[A-Z]/.test(ts)) {
            returnImports.add(ts);
        }
    }

    const lines: string[] = [
        `import { now } from '../../utils/now.js';`,
        `import { uuid } from '../../utils/uuid.js';`,
        `import { ${functionsName} } from '../../../${model.name}/${functionsName}.js';`,
        `import type { ${viewsName} } from '../${model.name}Ports.js';`,
        `import type { ${bagName}${returnImports.size ? `, ${[...returnImports].join(', ')}` : ''} } from '../${model.name}Types.js';`,
        ``,
        `export type ${readPascal}Deps = {`,
        `    views: ${viewsName}`,
        `};`,
        ``,
        `export async function ${read.name}(`
    ];

    for (const p of read.params) {
        lines.push(`    ${p.name}: ${tsTypeFromExpr(p.type)},`);
    }
    lines.push(`    deps: ${readPascal}Deps`);
    lines.push(`): Promise<${tsTypeBody(read.returnType)}> {`);
    lines.push(`    const bag: ${bagName} = {`);
    lines.push(`        id: uuid(),`);
    lines.push(`        timestamp: now(),`);
    for (const p of read.params) {
        lines.push(`        ${p.name},`);
    }
    lines.push(`    };`, ``);

    for (const pin of read.init?.pins ?? []) {
        lines.push(
            `    bag.${pin.name} = await ${functionsName}.${pinMethodName(pin.name)}(bag, deps.views);`
        );
    }

    lines.push(`    await ${functionsName}.read(bag, deps.views);`);
    const retFields = read.returnType.fields.map((f) => `${f.name}: bag.${f.name}!`).join(', ');
    lines.push(`    return { ${retFields} };`);
    lines.push(`}`, ``);

    return lines.join('\n');
}

export function emitHandwrittenOperationSkeleton(model: ModuleModel, operation: Operation): string {
    const opPascal = pascal(operation.name);
    const iface = `${opPascal}Functions`;
    const functionsName = `${operation.name}Functions`;
    const firstOutcome = operation.choose.outcomes[0]?.name ?? 'success';

    const lines: string[] = [
        `import type { ${iface} } from '../generated/${model.name}/${functionsName}.js';`,
        ``,
        `export const ${functionsName}: ${iface} = {`
    ];

    for (const pin of operation.init?.pins ?? []) {
        const method = pinMethodName(pin.name);
        const ts = pinTsType(pin);
        const stubReturn =
            ts === 'string'
                ? `''`
                : ts === 'boolean'
                  ? `false`
                  : ts === 'number'
                    ? `0`
                    : `undefined as never`;
        lines.push(`    async ${method}(_bag, _views) {`);
        lines.push(`        return ${stubReturn};`);
        lines.push(`    },`, ``);
    }

    lines.push(`    async choose(_bag, _views) {`);
    for (const set of operation.choose.sets) {
        const ts = tsTypeFromExpr(set.type);
        const stub =
            ts === 'string'
                ? `''`
                : ts === 'boolean'
                  ? `false`
                  : ts === 'number'
                    ? `0`
                    : `undefined as never`;
        lines.push(`        _bag.${set.name} = ${stub};`);
    }
    lines.push(`        return '${firstOutcome}';`);
    lines.push(`    }`);
    lines.push(`};`, ``);
    return lines.join('\n');
}

export function emitHandwrittenReadSkeleton(model: ModuleModel, read: Read): string {
    const readPascal = pascal(read.name);
    const iface = `${readPascal}Functions`;
    const functionsName = `${read.name}Functions`;

    const lines: string[] = [
        `import type { ${iface} } from '../generated/${model.name}/${functionsName}.js';`,
        ``,
        `export const ${functionsName}: ${iface} = {`
    ];

    for (const pin of read.init?.pins ?? []) {
        const method = pinMethodName(pin.name);
        const ts = pinTsType(pin);
        const stubReturn =
            ts === 'string'
                ? `''`
                : ts === 'boolean'
                  ? `false`
                  : ts === 'number'
                    ? `0`
                    : `undefined as never`;
        lines.push(`    async ${method}(_bag, _views) {`);
        lines.push(`        return ${stubReturn};`);
        lines.push(`    },`, ``);
    }

    lines.push(`    async read(_bag, _views) {`);
    for (const set of read.sets) {
        const ts = tsTypeFromExpr(set.type);
        const stub = ts.endsWith('[]')
            ? `[]`
            : ts === 'string'
              ? `''`
              : ts === 'boolean'
                ? `false`
                : `undefined as never`;
        lines.push(`        _bag.${set.name} = ${stub};`);
    }
    lines.push(`    }`);
    lines.push(`};`, ``);
    return lines.join('\n');
}
