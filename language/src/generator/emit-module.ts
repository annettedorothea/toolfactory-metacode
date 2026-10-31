import type {
    Command,
    EffectBinding,
    EffectFunction,
    Field,
    GatewayFunction,
    LookupFunction,
    On,
    Query,
    TypeExpr
} from '../generated/ast.js';
import { isTypeBody } from '../generated/ast.js';
import { matchCommandReturn } from '../return-bag.js';
import {
    bagTypeName,
    type BagFieldShape,
    type BagVersionEntry,
    versionTypeSuffix
} from './bag-versions.js';
import {
    bagFieldsForQuery,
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
    commandVersions: Record<string, BagVersionEntry[]>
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

    lines.push(`export const BAG_VERSION = '${model.version}';`, ``);

    for (const command of model.commands) {
        const entries = commandVersions[command.name] ?? [];
        for (const entry of entries) {
            const typeName = bagTypeName(command.name, entry.id);
            if (entry.kind === 'alias' && entry.aliasOf) {
                lines.push(
                    `export type ${typeName} = ${bagTypeName(command.name, entry.aliasOf)};`,
                    ``
                );
            } else if (entry.fields) {
                lines.push(...emitBagInterface(typeName, entry.fields));
            }
        }
        const currentName = bagTypeName(command.name, model.version);
        const unversioned = `${pascal(command.name)}Bag`;
        if (currentName !== unversioned) {
            lines.push(`export type ${unversioned} = ${currentName};`, ``);
        }
        lines.push(`export type ${pascal(command.name)}Outcome = ${outcomeUnion(command)};`, ``);
    }

    for (const query of model.queries) {
        const bagName = `${pascal(query.name)}Bag`;
        const fields = bagFieldsForQuery(query);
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

function typesImportLine(
    model: ModuleModel,
    fields: Field[],
    returnTypes: Array<TypeExpr | undefined>
): string[] {
    const used = new Set<string>();
    const collectNamed = (ts: string) => {
        const base = ts.replace(/\[\]/g, '');
        if (model.types.some((t) => t.name === base)) {
            used.add(base);
        }
    };
    for (const field of fields) {
        collectExprNamed(field.type, collectNamed);
    }
    for (const returnType of returnTypes) {
        if (returnType) {
            collectExprNamed(returnType, collectNamed);
        }
    }
    if (used.size === 0) {
        return [];
    }
    return [`import type { ${[...used].join(', ')} } from './${model.name}Types.js';`, ``];
}

export function emitModuleLookups(model: ModuleModel): string {
    const name = `${model.pascalName}Lookups`;
    const lines: string[] = [
        ...typesImportLine(
            model,
            model.lookups.flatMap((l) => l.params),
            model.lookups.map((l) => l.returnType)
        )
    ];
    lines.push(`export interface ${name} {`);
    for (const lookup of model.lookups) {
        lines.push(`    ${positionalMethod(lookup)}`);
    }
    lines.push(`}`, ``);
    return lines.join('\n');
}

export function emitModuleEffects(model: ModuleModel): string {
    const name = `${model.pascalName}Effects`;
    const lines: string[] = [
        ...typesImportLine(
            model,
            model.effects.flatMap((e) => e.params),
            model.effects.map((e) => e.returnType)
        )
    ];
    lines.push(`export interface ${name} {`);
    for (const effect of model.effects) {
        lines.push(`    ${effectMethod(effect)}`);
    }
    lines.push(`}`, ``);
    return lines.join('\n');
}

export function emitModuleGateways(model: ModuleModel): string {
    const name = `${model.pascalName}Gateways`;
    const lines: string[] = [
        ...typesImportLine(
            model,
            model.gateways.flatMap((g) => g.params),
            model.gateways.map((g) => g.returnType)
        )
    ];
    lines.push(`export interface ${name} {`);
    for (const gateway of model.gateways) {
        lines.push(`    ${positionalMethod(gateway)}`);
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

function positionalMethod(fn: LookupFunction | GatewayFunction): string {
    const params = fn.params.map((p) => fieldParam(p)).join(', ');
    return `${fn.name}(${params}): Promise<${tsTypeFromExpr(fn.returnType)}>`;
}

function effectMethod(effect: EffectFunction): string {
    const ret = effect.returnType ? tsTypeFromExpr(effect.returnType) : 'void';
    if (effect.params.length === 0) {
        return `${effect.name}(): Promise<${ret}>`;
    }
    const argsType = `{ ${effect.params.map((p) => `${p.name}${p.optional ? '?' : ''}: ${tsTypeFromExpr(p.type)}`).join('; ')} }`;
    return `${effect.name}(args: ${argsType}): Promise<${ret}>`;
}

export function emitCommandFunctionsInterface(model: ModuleModel, command: Command): string {
    const cmdPascal = pascal(command.name);
    const lookupsName = `${model.pascalName}Lookups`;
    const gatewaysName = `${model.pascalName}Gateways`;
    const bagName = `${cmdPascal}Bag`;
    const outcomeName = `${cmdPascal}Outcome`;
    const iface = `${cmdPascal}Functions`;

    const lines: string[] = [
        `import type { ${lookupsName} } from './${model.name}Lookups.js';`,
        `import type { ${gatewaysName} } from './${model.name}Gateways.js';`,
        `import type { ${bagName}, ${outcomeName} } from './${model.name}Types.js';`,
        ``,
        `export interface ${iface} {`
    ];

    for (const pin of command.pins) {
        lines.push(
            `    ${pinMethodName(pin.name)}(bag: ${bagName}, lookups: ${lookupsName}): Promise<${pinTsType(pin)}>`
        );
    }
    lines.push(
        `    resolve(bag: ${bagName}, lookups: ${lookupsName}, gateways: ${gatewaysName}): Promise<${outcomeName}>`
    );
    lines.push(`}`, ``);
    return lines.join('\n');
}

export function emitQueryFunctionsInterface(model: ModuleModel, query: Query): string {
    const queryPascal = pascal(query.name);
    const lookupsName = `${model.pascalName}Lookups`;
    const gatewaysName = `${model.pascalName}Gateways`;
    const bagName = `${queryPascal}Bag`;
    const iface = `${queryPascal}Functions`;

    const lines: string[] = [
        `import type { ${gatewaysName} } from './${model.name}Gateways.js';`,
        `import type { ${lookupsName} } from './${model.name}Lookups.js';`,
        `import type { ${bagName} } from './${model.name}Types.js';`,
        ``,
        `export interface ${iface} {`
    ];

    for (const pin of query.pins) {
        lines.push(
            `    ${pinMethodName(pin.name)}(bag: ${bagName}, lookups: ${lookupsName}): Promise<${pinTsType(pin)}>`
        );
    }
    lines.push(
        `    query(bag: ${bagName}, lookups: ${lookupsName}, gateways: ${gatewaysName}): Promise<void>`
    );
    lines.push(`}`, ``);
    return lines.join('\n');
}

export function emitCommandOrchestration(model: ModuleModel, command: Command): string {
    const cmdPascal = pascal(command.name);
    const lookupsName = `${model.pascalName}Lookups`;
    const effectsName = `${model.pascalName}Effects`;
    const gatewaysName = `${model.pascalName}Gateways`;
    const bagName = `${cmdPascal}Bag`;
    const outcomeName = `${cmdPascal}Outcome`;
    const functionsName = `${command.name}Functions`;
    const depsName = `${cmdPascal}Deps`;
    const applyName = `apply${cmdPascal}Effects`;

    let needsRequireBagFields = false;
    const returnMatch = matchCommandReturn(command);
    for (const outcome of command.outcomes) {
        for (const binding of outcome.effects) {
            const required = (binding.effect.ref?.params ?? []).filter((p) => !p.optional);
            if (required.length > 0) {
                needsRequireBagFields = true;
            }
        }
    }

    const returnImports = collectReturnMatchImports(command);
    const typeImports = [bagName, outcomeName, ...returnImports];

    const callTargets = collectCallTargets(command);

    const lines: string[] = [
        `import { APP_VERSION, type Journal, type JournalStage } from '../../journal/journal.js';`
    ];
    if (needsRequireBagFields) {
        lines.push(`import { requireBagFields } from '../../utils/requireBagFields.js';`);
    }
    lines.push(
        `import type { Runtime } from '../../utils/runtime.js';`,
        `import type { Transaction } from '../../utils/transaction.js';`,
        `import { ${functionsName} } from '../../../${model.name}/${functionsName}.js';`
    );
    for (const target of callTargets) {
        lines.push(`import { ${target.name} } from './${target.name}.js';`);
    }
    lines.push(
        `import type { ${lookupsName} } from '../${model.name}Lookups.js';`,
        `import type { ${effectsName} } from '../${model.name}Effects.js';`,
        `import type { ${gatewaysName} } from '../${model.name}Gateways.js';`,
        `import type { ${typeImports.join(', ')} } from '../${model.name}Types.js';`,
        `import { BAG_VERSION } from '../${model.name}Types.js';`
    );

    lines.push(
        ``,
        `const MODULE = '${model.name}';`,
        `const COMMAND = '${command.name}';`,
        ``,
        `export type ${depsName} = Runtime & {`,
        `    lookups: ${lookupsName}`,
        `    effects: ${effectsName}`,
        `    gateways: ${gatewaysName}`,
        `    journal: Journal`,
        `    transaction: Transaction`,
        `};`,
        ``
    );

    const returnTs = `: Promise<${commandReturnTs(command)}>`;

    lines.push(`export async function ${command.name}(`);
    for (const p of command.params) {
        lines.push(`    ${callParam(p)},`);
    }
    lines.push(`    deps: ${depsName}`);
    lines.push(`)${returnTs} {`);

    lines.push(`    const bag: ${bagName} = {`);
    lines.push(`        id: deps.uuid(),`);
    lines.push(`        timestamp: deps.now(),`);
    lines.push(`        bagVersion: BAG_VERSION,`);
    for (const p of command.params) {
        lines.push(`        ${p.name},`);
    }
    lines.push(`    };`);
    lines.push(`    let stage: JournalStage = 'beforePins';`);
    lines.push(`    try {`);
    lines.push(`        await deps.transaction.begin();`);

    lines.push(
        ...emitJournalWrite([
            'stage',
            'module: MODULE',
            'command: COMMAND',
            'bagVersion: bag.bagVersion',
            'appVersion: APP_VERSION',
            'bag'
        ])
    );
    lines.push(``, `        stage = 'beforeResolve';`);

    for (const pin of command.pins) {
        const method = pinMethodName(pin.name);
        lines.push(`        bag.${pin.name} = await ${functionsName}.${method}(bag, deps.lookups);`);
    }

    lines.push(
        ...emitJournalWrite([
            'stage',
            'module: MODULE',
            'command: COMMAND',
            'bagVersion: bag.bagVersion',
            'appVersion: APP_VERSION',
            'bag'
        ])
    );
    lines.push(
        ``,
        `        stage = 'afterResolve';`,
        `        const outcome: ${outcomeName} = await ${functionsName}.resolve(bag, deps.lookups, deps.gateways);`
    );
    lines.push(
        ...emitJournalWrite([
            'stage',
            'module: MODULE',
            'command: COMMAND',
            'bagVersion: bag.bagVersion',
            'appVersion: APP_VERSION',
            'bag',
            'outcome'
        ])
    );

    for (const outcome of command.outcomes) {
        lines.push(`        if (outcome === '${outcome.name}') {`);
        lines.push(
            ...emitEffectCalls(outcome.effects, 'deps.effects', '            ')
        );

        lines.push(`            stage = 'beforeReturn';`);
        lines.push(
            ...emitJournalWrite(
                [
                    'stage',
                    'module: MODULE',
                    'command: COMMAND',
                    'bagVersion: bag.bagVersion',
                    'appVersion: APP_VERSION',
                    'bag',
                    'outcome'
                ],
                '            '
            )
        );
        lines.push(`            await deps.transaction.commit();`);
        lines.push(...emitOutcomeCalls(outcome));
        lines.push(...emitCommandReturn(returnMatch));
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
            'command: COMMAND',
            'bagVersion: bag.bagVersion',
            'appVersion: APP_VERSION',
            'bag',
            'error'
        ])
    );
    lines.push(
        `        await deps.transaction.rollback();`,
        `        throw error;`,
        `    }`,
        `}`,
        ``
    );

    lines.push(...emitApplyEffects(command, applyName, effectsName, bagName, outcomeName));

    return lines.join('\n');
}

function emitEffectCalls(
    bindings: EffectBinding[],
    effectsExpr: string,
    indent: string
): string[] {
    const lines: string[] = [];
    for (const binding of bindings) {
        const effect = binding.effect.ref;
        if (!effect) {
            continue;
        }
        const assign = binding.bagName ? `bag.${binding.bagName} = ` : '';
        if (effect.params.length === 0) {
            lines.push(`${indent}${assign}await ${effectsExpr}.${effect.name}();`);
        } else {
            const required = effect.params.filter((p) => !p.optional);
            if (required.length > 0) {
                const fieldList = required.map((p) => `'${p.name}'`).join(', ');
                lines.push(`${indent}requireBagFields(bag, [${fieldList}] as const);`);
            }
            lines.push(`${indent}${assign}await ${effectsExpr}.${effect.name}({`);
            for (const param of effect.params) {
                lines.push(`${indent}    ${param.name}: bag.${param.name},`);
            }
            lines.push(`${indent}});`);
        }
    }
    return lines;
}

function emitApplyEffects(
    command: Command,
    applyName: string,
    effectsName: string,
    bagName: string,
    outcomeName: string
): string[] {
    const lines: string[] = [
        `export async function ${applyName}(`,
        `    outcome: ${outcomeName},`,
        `    bag: ${bagName},`,
        `    effects: ${effectsName}`,
        `): Promise<void> {`
    ];

    for (const outcome of command.outcomes) {
        lines.push(`    if (outcome === '${outcome.name}') {`);
        lines.push(...emitEffectCalls(outcome.effects, 'effects', '        '));
        lines.push(`        return;`);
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

function emitCommandReturn(match: ReturnType<typeof matchCommandReturn>): string[] {
    if (match.kind === 'props') {
        const fields = match.fieldNames.map((name) => `${name}: bag.${name}!`).join(', ');
        return [`            return { ${fields} };`];
    }
    return [`            return;`];
}

function collectCallTargets(command: Command): Command[] {
    const byName = new Map<string, Command>();
    for (const outcome of command.outcomes) {
        for (const targetRef of outcome.calls?.targets ?? []) {
            const target = targetRef.ref;
            if (target) {
                byName.set(target.name, target);
            }
        }
    }
    return [...byName.values()];
}

function emitOutcomeCalls(outcome: On): string[] {
    const lines: string[] = [];
    for (const targetRef of outcome.calls?.targets ?? []) {
        const target = targetRef.ref;
        if (!target) {
            continue;
        }
        if (target.params.length === 0) {
            lines.push(`            await ${target.name}(deps);`);
        } else {
            const args = target.params.map((p) => `bag.${p.name}`).join(', ');
            lines.push(`            await ${target.name}(${args}, deps);`);
        }
    }
    return lines;
}

function commandReturnTs(command: Command): string {
    const match = matchCommandReturn(command);
    if (match.kind === 'none' || match.kind === 'error' || !command.returnType) {
        return 'void';
    }
    return tsTypeFromExpr(command.returnType);
}

function collectReturnMatchImports(command: Command): string[] {
    const names = new Set<string>();
    if (!command.returnType) {
        return [];
    }
    collectExprNamed(command.returnType, (ts) => {
        const base = ts.replace(/\[\]/g, '');
        if (/^[A-Z]/.test(base) && !base.startsWith('{')) {
            names.add(base.split(' ')[0]!);
        }
    });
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

export function emitQueryOrchestration(model: ModuleModel, query: Query): string {
    const queryPascal = pascal(query.name);
    const lookupsName = `${model.pascalName}Lookups`;
    const gatewaysName = `${model.pascalName}Gateways`;
    const bagName = `${queryPascal}Bag`;
    const functionsName = `${query.name}Functions`;
    const depsName = `${queryPascal}Deps`;

    const returnImports = new Set<string>();
    for (const field of query.returnType.fields) {
        const ts = tsTypeFromExpr(field.type).replace(/\[\]/g, '');
        if (/^[A-Z]/.test(ts)) {
            returnImports.add(ts);
        }
    }

    const typeImportList = [bagName, ...returnImports];

    const lines: string[] = [
        `import { APP_VERSION, type Journal, type JournalStage } from '../../journal/journal.js';`,
        `import type { Runtime } from '../../utils/runtime.js';`,
        `import { ${functionsName} } from '../../../${model.name}/${functionsName}.js';`,
        `import type { ${gatewaysName} } from '../${model.name}Gateways.js';`,
        `import type { ${lookupsName} } from '../${model.name}Lookups.js';`,
        `import type { ${typeImportList.join(', ')} } from '../${model.name}Types.js';`,
        `import { BAG_VERSION } from '../${model.name}Types.js';`,
        ``,
        `const MODULE = '${model.name}';`,
        `const QUERY = '${query.name}';`,
        ``,
        `export type ${depsName} = Runtime & {`,
        `    lookups: ${lookupsName}`,
        `    gateways: ${gatewaysName}`,
        `    journal: Journal`,
        `};`,
        ``,
        `export async function ${query.name}(`
    ];

    for (const p of query.params) {
        lines.push(`    ${callParam(p)},`);
    }
    lines.push(`    deps: ${depsName}`);
    lines.push(`): Promise<${tsTypeBody(query.returnType)}> {`);
    lines.push(`    const bag: ${bagName} = {`);
    lines.push(`        id: deps.uuid(),`);
    lines.push(`        timestamp: deps.now(),`);
    lines.push(`        bagVersion: BAG_VERSION,`);
    for (const p of query.params) {
        lines.push(`        ${p.name},`);
    }
    lines.push(`    };`);
    lines.push(`    let stage: JournalStage = 'beforePins';`);
    lines.push(`    try {`);
    lines.push(
        ...emitJournalWrite([
            'stage',
            'module: MODULE',
            'query: QUERY',
            'bagVersion: bag.bagVersion',
            'appVersion: APP_VERSION',
            'bag'
        ])
    );

    for (const pin of query.pins) {
        lines.push(
            `        bag.${pin.name} = await ${functionsName}.${pinMethodName(pin.name)}(bag, deps.lookups);`
        );
    }

    lines.push(
        ``,
        `        await ${functionsName}.query(bag, deps.lookups, deps.gateways);`,
        `        stage = 'beforeReturn';`
    );
    lines.push(
        ...emitJournalWrite([
            'stage',
            'module: MODULE',
            'query: QUERY',
            'bagVersion: bag.bagVersion',
            'appVersion: APP_VERSION',
            'bag'
        ])
    );
    const retFields = query.returnType.fields.map((f) => `${f.name}: bag.${f.name}!`).join(', ');
    lines.push(`        return { ${retFields} };`);
    lines.push(`    } catch (error) {`);
    lines.push(
        ...emitJournalWrite([
            'stage',
            'module: MODULE',
            'query: QUERY',
            'bagVersion: bag.bagVersion',
            'appVersion: APP_VERSION',
            'bag',
            'error'
        ])
    );
    lines.push(`        throw error;`, `    }`, `}`, ``);

    return lines.join('\n');
}

export function emitHandwrittenCommandSkeleton(model: ModuleModel, command: Command): string {
    const cmdPascal = pascal(command.name);
    const iface = `${cmdPascal}Functions`;
    const functionsName = `${command.name}Functions`;
    const firstOutcome = command.outcomes[0]?.name ?? 'success';

    const lines: string[] = [
        `import type { ${iface} } from '../generated/${model.name}/${functionsName}.js';`,
        ``,
        `export const ${functionsName}: ${iface} = {`
    ];

    for (const pin of command.pins) {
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
        lines.push(`    async ${method}(_bag, _lookups) {`);
        lines.push(`        return ${stubReturn};`);
        lines.push(`    },`, ``);
    }

    lines.push(`    async resolve(_bag, _lookups, _gateways) {`);
    for (const set of command.sets) {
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

export function emitHandwrittenQuerySkeleton(model: ModuleModel, query: Query): string {
    const queryPascal = pascal(query.name);
    const iface = `${queryPascal}Functions`;
    const functionsName = `${query.name}Functions`;

    const lines: string[] = [
        `import type { ${iface} } from '../generated/${model.name}/${functionsName}.js';`,
        ``,
        `export const ${functionsName}: ${iface} = {`
    ];

    for (const pin of query.pins) {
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
        lines.push(`    async ${method}(_bag, _lookups) {`);
        lines.push(`        return ${stubReturn};`);
        lines.push(`    },`, ``);
    }

    lines.push(`    async query(_bag, _lookups, _gateways) {`);
    for (const set of query.sets) {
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
        `import type { ${effectsName} } from './${model.name}Effects.js';`,
        `import { migrateBag } from '../../${model.name}/migrate.js';`
    ];

    for (const command of model.commands) {
        const cmdPascal = pascal(command.name);
        lines.push(
            `import { apply${cmdPascal}Effects } from './commands/${command.name}.js';`,
            `import type { ${cmdPascal}Bag, ${cmdPascal}Outcome } from './${model.name}Types.js';`
        );
    }

    lines.push(
        ``,
        `export async function replayAfterResolve(`,
        `    records: JournalRecord[],`,
        `    effects: ${effectsName}`,
        `): Promise<void> {`,
        `    const successful = records.filter(`,
        `        (r) =>`,
        `            r.stage === 'afterResolve' &&`,
        `            r.command !== undefined &&`,
        `            r.error === undefined &&`,
        `            r.outcome !== undefined`,
        `    );`,
        ``,
        `    for (const record of successful) {`,
        `        const migrated = migrateBag(record.command!, record.bagVersion, record.bag);`,
        `        const outcome = record.outcome!;`,
        ``
    );

    for (const command of model.commands) {
        const cmdPascal = pascal(command.name);
        lines.push(
            `        if (migrated.command === '${command.name}') {`,
            `            await apply${cmdPascal}Effects(`,
            `                outcome as ${cmdPascal}Outcome,`,
            `                migrated.bag as ${cmdPascal}Bag,`,
            `                effects`,
            `            );`,
            `            continue;`,
            `        }`
        );
    }

    lines.push(
        `        throw new Error(\`No replay handler for command '\${migrated.command}'\`);`,
        `    }`,
        `}`,
        ``
    );

    return lines.join('\n');
}

export function emitHandwrittenMigrateSkeleton(_model: ModuleModel): string {
    return `export function migrateBag(
    command: string,
    _bagVersion: string,
    bag: object
): { command: string; bag: object } {
    return { command, bag };
}
`;
}

export { versionTypeSuffix };
