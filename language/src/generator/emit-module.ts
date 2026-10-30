import type { EffectFunction, Field, Operation, Read, TypeExpr } from '../generated/ast.js';
import { isTypeBody } from '../generated/ast.js';
import { matchOperationReturn, returningEffects } from '../return-bag.js';
import {
    bagTypeName,
    type BagFieldShape,
    type BagVersionEntry,
    versionTypeSuffix
} from './bag-versions.js';
import {
    bagFieldsForRead,
    type ModuleModel,
    outcomeUnion,
    pascal,
    pinMethodName,
    pinTsType,
    tsTypeBody,
    tsTypeFromExpr
} from './module-model.js';

export function emitModuleTypes(
    model: ModuleModel,
    operationVersions: Record<string, BagVersionEntry[]>
): string {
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

    lines.push(`export type BagAuto = {`);
    lines.push(`    id: string`);
    lines.push(`    timestamp: string`);
    lines.push(`};`, ``);

    lines.push(`export const MODULE_VERSION = '${model.version}';`, ``);

    for (const op of model.operations) {
        const entries = operationVersions[op.name] ?? [];
        for (const entry of entries) {
            const typeName = bagTypeName(op.name, entry.id);
            if (entry.kind === 'alias' && entry.aliasOf) {
                lines.push(`export type ${typeName} = ${bagTypeName(op.name, entry.aliasOf)};`, ``);
            } else if (entry.fields) {
                lines.push(...emitBagInterface(typeName, entry.fields));
            }
        }
        const currentName = bagTypeName(op.name, model.version);
        const unversioned = `${pascal(op.name)}Bag`;
        if (currentName !== unversioned) {
            lines.push(`export type ${unversioned} = ${currentName};`, ``);
        }
        lines.push(`export type ${pascal(op.name)}Outcome = ${outcomeUnion(op)};`, ``);
        lines.push(...emitReturnBagType(op));
    }

    for (const read of model.reads) {
        const bagName = `${pascal(read.name)}Bag`;
        const fields = bagFieldsForRead(read);
        lines.push(...emitBagInterface(bagName, fields));
    }

    return lines.join('\n');
}

function emitBagInterface(typeName: string, fields: BagFieldShape[]): string[] {
    const lines = [`export type ${typeName} = {`];
    for (const f of fields) {
        lines.push(`    ${f.name}${f.optional ? '?' : ''}: ${f.ts}`);
    }
    lines.push(`};`, ``);
    return lines;
}

export function emitModulePorts(model: ModuleModel): string {
    const viewsName = `${model.pascalName}Views`;
    const effectsName = `${model.pascalName}Effects`;
    const lines: string[] = [];

    const usedNamedTypes = new Set<string>();
    const collectNamed = (ts: string) => {
        const base = ts.replace(/\[\]/g, '');
        if (model.types.some((t) => t.name === base)) {
            usedNamedTypes.add(base);
        }
    };
    for (const view of model.views) {
        collectNamed(tsTypeFromExpr(view.returnType));
        for (const p of view.params) {
            collectNamed(tsTypeFromExpr(p.type));
        }
    }
    for (const effect of model.effects) {
        for (const p of effect.params) {
            collectNamed(tsTypeFromExpr(p.type));
        }
        if (effect.returnType) {
            collectExprNamed(effect.returnType, collectNamed);
        }
    }
    if (usedNamedTypes.size > 0) {
        lines.push(
            `import type { ${[...usedNamedTypes].join(', ')} } from './${model.name}Types.js';`,
            ``
        );
    }

    lines.push(`export interface ${viewsName} {`);
    for (const view of model.views) {
        const params = view.params.map((p) => fieldParam(p)).join(', ');
        lines.push(`    ${view.name}(${params}): Promise<${tsTypeFromExpr(view.returnType)}>`);
    }
    lines.push(`}`, ``);

    lines.push(`export interface ${effectsName} {`);
    for (const effect of model.effects) {
        lines.push(`    ${effectMethod(effect)}`);
    }
    lines.push(`}`, ``);

    return lines.join('\n');
}

function fieldParam(field: Field): string {
    return `${field.name}${field.optional ? '?' : ''}: ${tsTypeFromExpr(field.type)}`;
}

function callParam(field: Field): string {
    const ts = tsTypeFromExpr(field.type);
    if (field.optional) {
        return `${field.name}: ${ts} | undefined`;
    }
    return `${field.name}: ${ts}`;
}

function effectMethod(effect: EffectFunction): string {
    const ret = effect.returnType ? tsTypeFromExpr(effect.returnType) : 'void';
    if (effect.params.length === 0) {
        return `${effect.name}(): Promise<${ret}>`;
    }
    const argsType = `{ ${effect.params.map((p) => `${p.name}${p.optional ? '?' : ''}: ${tsTypeFromExpr(p.type)}`).join('; ')} }`;
    return `${effect.name}(args: ${argsType}): Promise<${ret}>`;
}

function emitReturnBagType(operation: Operation): string[] {
    const name = `${pascal(operation.name)}ReturnBag`;
    const effects = returningEffects(operation);
    if (effects.length === 0) {
        return [`export type ${name} = Record<string, never>;`, ``];
    }
    const lines = [`export type ${name} = {`];
    for (const effect of effects) {
        lines.push(`    ${effect.name}?: ${tsTypeFromExpr(effect.effect.returnType!)}`);
    }
    lines.push(`};`, ``);
    return lines;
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
        `export interface ${iface} {`
    ];

    for (const pin of operation.init?.pins ?? []) {
        lines.push(
            `    ${pinMethodName(pin.name)}(bag: ${bagName}, views: ${viewsName}): Promise<${pinTsType(pin)}>`
        );
    }
    lines.push(`    choose(bag: ${bagName}, views: ${viewsName}): Promise<${outcomeName}>`);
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
    const depsName = `${opPascal}Deps`;
    const applyName = `apply${opPascal}Effects`;

    const triggerOps = new Set<string>();
    let needsRequireBagFields = false;
    const returnMatch = matchOperationReturn(operation);
    for (const outcome of operation.choose.outcomes) {
        for (const call of outcome.effectList?.calls ?? []) {
            const required = (call.effect.ref?.params ?? []).filter((p) => !p.optional);
            if (required.length > 0) {
                needsRequireBagFields = true;
            }
        }
        for (const link of outcome.triggers?.targets ?? []) {
            const target = link.operation.ref?.name ?? link.operation.$refText;
            if (target) {
                triggerOps.add(target);
            }
            const targetOp = model.operations.find((o) => o.name === target);
            if ((targetOp?.params ?? []).some((p) => !p.optional)) {
                needsRequireBagFields = true;
            }
        }
    }

    const returnBagName = `${opPascal}ReturnBag`;
    const returnImports = collectReturnMatchImports(operation);
    const typeImports = [bagName, outcomeName, returnBagName, ...returnImports];

    const lines: string[] = [
        `import type { Journal, JournalStage } from '../../journal/journal.js';`,
        `import { now } from '../../utils/now.js';`
    ];
    if (needsRequireBagFields) {
        lines.push(`import { requireBagFields } from '../../utils/requireBagFields.js';`);
    }
    lines.push(
        `import { uuid } from '../../utils/uuid.js';`,
        `import { ${functionsName} } from '../../../${model.name}/${functionsName}.js';`,
        `import type { ${effectsName}, ${viewsName} } from '../${model.name}Ports.js';`,
        `import type { ${typeImports.join(', ')} } from '../${model.name}Types.js';`,
        `import { MODULE_VERSION } from '../${model.name}Types.js';`
    );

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

    lines.push(
        ...emitApplyEffects(operation, applyName, effectsName, bagName, outcomeName, returnBagName)
    );

    const returnTs = `: Promise<${operationReturnTs(operation)}>`;

    lines.push(`export async function ${operation.name}(`);
    for (const p of operation.params) {
        lines.push(`    ${callParam(p)},`);
    }
    lines.push(`    deps: ${depsName}`);
    lines.push(`)${returnTs} {`);

    lines.push(`    const bag: ${bagName} = {`);
    lines.push(`        id: uuid(),`);
    lines.push(`        timestamp: now(),`);
    lines.push(`        version: MODULE_VERSION,`);
    for (const p of operation.params) {
        lines.push(`        ${p.name},`);
    }
    lines.push(`    };`);
    lines.push(`    let stage: JournalStage = 'beforeInit';`);
    lines.push(`    try {`);

    lines.push(
        ...emitJournalWrite([
            'stage',
            'module: MODULE',
            'operation: OPERATION',
            'version: bag.version',
            'bag'
        ])
    );
    lines.push(``, `        stage = 'beforeChoose';`);

    for (const pin of operation.init?.pins ?? []) {
        const method = pinMethodName(pin.name);
        lines.push(`        bag.${pin.name} = await ${functionsName}.${method}(bag, deps.views);`);
    }

    lines.push(
        ...emitJournalWrite([
            'stage',
            'module: MODULE',
            'operation: OPERATION',
            'version: bag.version',
            'bag'
        ])
    );
    lines.push(
        ``,
        `        stage = 'beforeEffects';`,
        `        const outcome: ${outcomeName} = await ${functionsName}.choose(bag, deps.views);`
    );
    lines.push(
        ...emitJournalWrite([
            'stage',
            'module: MODULE',
            'operation: OPERATION',
            'version: bag.version',
            'bag',
            'outcome'
        ])
    );

    for (const outcome of operation.choose.outcomes) {
        lines.push(`        if (outcome === '${outcome.name}') {`);
        lines.push(`            const returnBag = await ${applyName}(outcome, bag, deps.effects);`);

        for (const link of outcome.triggers?.targets ?? []) {
            const target = link.operation.ref?.name ?? link.operation.$refText;
            const targetOp = model.operations.find((o) => o.name === target);
            if (!targetOp) {
                continue;
            }
            const requiredParams = targetOp.params.filter((p) => !p.optional);
            if (targetOp.params.length === 0) {
                lines.push(`            await ${target}(deps);`);
            } else {
                if (requiredParams.length > 0) {
                    const fieldList = requiredParams.map((p) => `'${p.name}'`).join(', ');
                    lines.push(`            requireBagFields(bag, [${fieldList}] as const);`);
                }
                const args = targetOp.params.map((p) => `bag.${p.name}`).join(', ');
                lines.push(`            await ${target}(${args}, deps);`);
            }
        }

        lines.push(`            stage = 'afterEffects';`);
        lines.push(
            ...emitJournalWrite(
                [
                    'stage',
                    'module: MODULE',
                    'operation: OPERATION',
                    'version: bag.version',
                    'bag',
                    'outcome',
                    'returns: returnBag'
                ],
                '            '
            )
        );
        lines.push(...emitOperationReturn(returnMatch));
        lines.push(`        }`);
    }

    lines.push(
        `        const _exhaustive: never = outcome;`,
        `        throw new Error(\`Unhandled outcome '\${_exhaustive}'\`);`,
        `    } catch (error) {`
    );
    lines.push(
        ...emitJournalWrite([
            'stage',
            'module: MODULE',
            'operation: OPERATION',
            'version: bag.version',
            'bag',
            'error'
        ])
    );
    lines.push(`        throw error;`, `    }`, `}`, ``);

    return lines.join('\n');
}

function emitApplyEffects(
    operation: Operation,
    applyName: string,
    effectsName: string,
    bagName: string,
    outcomeName: string,
    returnBagName: string
): string[] {
    const lines: string[] = [
        `export async function ${applyName}(`,
        `    outcome: ${outcomeName},`,
        `    bag: ${bagName},`,
        `    effects: ${effectsName}`,
        `): Promise<${returnBagName}> {`,
        `    const returns: ${returnBagName} = {};`
    ];

    for (const outcome of operation.choose.outcomes) {
        lines.push(`    if (outcome === '${outcome.name}') {`);
        for (const call of outcome.effectList?.calls ?? []) {
            const effect = call.effect.ref;
            if (!effect) {
                continue;
            }
            const assign = effect.returnType ? `returns.${effect.name} = ` : '';
            if (effect.params.length === 0) {
                lines.push(`        ${assign}await effects.${effect.name}();`);
            } else {
                const required = effect.params.filter((p) => !p.optional);
                if (required.length > 0) {
                    const fieldList = required.map((p) => `'${p.name}'`).join(', ');
                    lines.push(`        requireBagFields(bag, [${fieldList}] as const);`);
                }
                lines.push(`        ${assign}await effects.${effect.name}({`);
                for (const param of effect.params) {
                    lines.push(`            ${param.name}: bag.${param.name},`);
                }
                lines.push(`        });`);
            }
        }
        lines.push(`        return returns;`);
        lines.push(`    }`);
    }

    lines.push(
        `    const _exhaustive: never = outcome;`,
        `    throw new Error(\`Unhandled outcome '\${_exhaustive}'\`);`,
        `}`,
        ``
    );
    return lines;
}

function emitJournalWrite(fields: string[], indent = '        '): string[] {
    return [
        `${indent}await deps.journal.write({`,
        ...fields.map((f) => `${indent}    ${f},`),
        `${indent}});`
    ];
}

function emitOperationReturn(match: ReturnType<typeof matchOperationReturn>): string[] {
    if (match.kind === 'value') {
        return [`            return returnBag.${match.effectName};`];
    }
    if (match.kind === 'props') {
        const fields = match.effectNames.map((name) => `${name}: returnBag.${name}`).join(', ');
        return [`            return { ${fields} };`];
    }
    return [`            return;`];
}

function operationReturnTs(operation: Operation): string {
    const match = matchOperationReturn(operation);
    if (match.kind === 'none' || match.kind === 'error') {
        return 'void';
    }
    const effects = returningEffects(operation);
    if (match.kind === 'value') {
        const effect = effects.find((item) => item.name === match.effectName);
        return `${tsTypeFromExpr(effect!.effect.returnType!)} | undefined`;
    }
    const fields = match.effectNames.map((name) => {
        const effect = effects.find((item) => item.name === name);
        return `${name}?: ${tsTypeFromExpr(effect!.effect.returnType!)}`;
    });
    return `{ ${fields.join('; ')} }`;
}

function collectReturnMatchImports(operation: Operation): string[] {
    const names = new Set<string>();
    const match = matchOperationReturn(operation);
    const effects = returningEffects(operation);
    const selected =
        match.kind === 'value'
            ? effects.filter((effect) => effect.name === match.effectName)
            : match.kind === 'props'
              ? effects.filter((effect) => match.effectNames.includes(effect.name))
              : [];
    for (const effect of selected) {
        if (effect.effect.returnType) {
            collectExprNamed(effect.effect.returnType, (ts) => {
                const base = ts.replace(/\[\]/g, '');
                if (/^[A-Z]/.test(base) && !base.startsWith('{')) {
                    names.add(base.split(' ')[0]!);
                }
            });
        }
    }
    return [...names];
}

function collectExprNamed(type: TypeExpr, collect: (ts: string) => void): void {
    collect(tsTypeFromExpr(type));
    if (isTypeBody(type.primary)) {
        for (const field of type.primary.fields) {
            collectExprNamed(field.type, collect);
        }
    }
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

    const typeImportList = [bagName, ...returnImports];

    const lines: string[] = [
        `import { now } from '../../utils/now.js';`,
        `import { uuid } from '../../utils/uuid.js';`,
        `import { ${functionsName} } from '../../../${model.name}/${functionsName}.js';`,
        `import type { ${viewsName} } from '../${model.name}Ports.js';`,
        `import type { ${typeImportList.join(', ')} } from '../${model.name}Types.js';`,
        ``,
        `export type ${readPascal}Deps = {`,
        `    views: ${viewsName}`,
        `};`,
        ``,
        `export async function ${read.name}(`
    ];

    for (const p of read.params) {
        lines.push(`    ${callParam(p)},`);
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

export function emitModuleReplay(model: ModuleModel): string {
    const effectsName = `${model.pascalName}Effects`;
    const lines: string[] = [
        `import type { JournalRecord } from '../journal/journal.js';`,
        `import type { ${effectsName} } from './${model.name}Ports.js';`,
        `import { migrateBag } from '../../${model.name}/migrate.js';`
    ];

    for (const op of model.operations) {
        const opPascal = pascal(op.name);
        lines.push(
            `import { apply${opPascal}Effects } from './operations/${op.name}.js';`,
            `import type { ${opPascal}Bag, ${opPascal}Outcome } from './${model.name}Types.js';`
        );
    }

    lines.push(
        ``,
        `export async function replayBeforeEffects(`,
        `    records: JournalRecord[],`,
        `    effects: ${effectsName}`,
        `): Promise<void> {`,
        `    const successful = records.filter(`,
        `        (r) => r.stage === 'beforeEffects' && r.error === undefined && r.outcome !== undefined`,
        `    );`,
        ``,
        `    for (const record of successful) {`,
        `        const migrated = migrateBag(record.operation, record.version, record.bag);`,
        `        const outcome = record.outcome!;`,
        ``
    );

    for (const op of model.operations) {
        const opPascal = pascal(op.name);
        lines.push(
            `        if (migrated.operation === '${op.name}') {`,
            `            await apply${opPascal}Effects(`,
            `                outcome as ${opPascal}Outcome,`,
            `                migrated.bag as ${opPascal}Bag,`,
            `                effects`,
            `            );`,
            `            continue;`,
            `        }`
        );
    }

    lines.push(
        `        throw new Error(\`No replay handler for operation '\${migrated.operation}'\`);`,
        `    }`,
        `}`,
        ``
    );

    return lines.join('\n');
}

export function emitHandwrittenMigrateSkeleton(_model: ModuleModel): string {
    return `export function migrateBag(
    operation: string,
    _version: string,
    bag: object
): { operation: string; bag: object } {
    return { operation, bag };
}
`;
}

export { versionTypeSuffix };
