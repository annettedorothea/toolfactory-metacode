import type {
    Command,
    EffectFunction,
    Field,
    GatewayFunction,
    LookupFunction,
    Query,
    TypeExpr
} from '../generated/ast.js';
import { isTypeBody } from '../generated/ast.js';
import { matchCommandReturn, returningEffects } from '../return-bag.js';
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

    lines.push(`export const MODULE_VERSION = '${model.version}';`, ``);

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
        lines.push(...emitReturnBagType(command));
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

function emitReturnBagType(command: Command): string[] {
    const name = `${pascal(command.name)}ReturnBag`;
    const effects = returningEffects(command);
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

    for (const pin of command.init?.pins ?? []) {
        lines.push(
            `    ${pinMethodName(pin.name)}(bag: ${bagName}, lookups: ${lookupsName}): Promise<${pinTsType(pin)}>`
        );
    }
    lines.push(
        `    choose(bag: ${bagName}, lookups: ${lookupsName}, gateways: ${gatewaysName}): Promise<${outcomeName}>`
    );
    lines.push(`}`, ``);
    return lines.join('\n');
}

export function emitQueryFunctionsInterface(model: ModuleModel, query: Query): string {
    const queryPascal = pascal(query.name);
    const lookupsName = `${model.pascalName}Lookups`;
    const bagName = `${queryPascal}Bag`;
    const iface = `${queryPascal}Functions`;

    const lines: string[] = [
        `import type { ${lookupsName} } from './${model.name}Lookups.js';`,
        `import type { ${bagName} } from './${model.name}Types.js';`,
        ``,
        `export interface ${iface} {`
    ];

    for (const pin of query.init?.pins ?? []) {
        lines.push(
            `    ${pinMethodName(pin.name)}(bag: ${bagName}, lookups: ${lookupsName}): Promise<${pinTsType(pin)}>`
        );
    }
    lines.push(`    query(bag: ${bagName}, lookups: ${lookupsName}): Promise<void>`);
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

    const triggerCommands = new Set<string>();
    let needsRequireBagFields = false;
    const returnMatch = matchCommandReturn(command);
    for (const outcome of command.choose.outcomes) {
        for (const call of outcome.effectList?.calls ?? []) {
            const required = (call.effect.ref?.params ?? []).filter((p) => !p.optional);
            if (required.length > 0) {
                needsRequireBagFields = true;
            }
        }
        for (const link of outcome.triggers?.targets ?? []) {
            const target = link.command.ref?.name ?? link.command.$refText;
            if (target) {
                triggerCommands.add(target);
            }
            const targetCommand = model.commands.find((c) => c.name === target);
            if ((targetCommand?.params ?? []).some((p) => !p.optional)) {
                needsRequireBagFields = true;
            }
        }
    }

    const returnBagName = `${cmdPascal}ReturnBag`;
    const returnImports = collectReturnMatchImports(command);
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
        `import type { ${lookupsName} } from '../${model.name}Lookups.js';`,
        `import type { ${effectsName} } from '../${model.name}Effects.js';`,
        `import type { ${gatewaysName} } from '../${model.name}Gateways.js';`,
        `import type { ${typeImports.join(', ')} } from '../${model.name}Types.js';`,
        `import { MODULE_VERSION } from '../${model.name}Types.js';`
    );

    for (const trigger of triggerCommands) {
        lines.push(`import { ${trigger} } from './${trigger}.js';`);
    }

    lines.push(
        ``,
        `const MODULE = '${model.name}';`,
        `const COMMAND = '${command.name}';`,
        ``,
        `export type ${depsName} = {`,
        `    lookups: ${lookupsName}`,
        `    effects: ${effectsName}`,
        `    gateways: ${gatewaysName}`,
        `    journal: Journal`,
        `};`,
        ``
    );

    lines.push(
        ...emitApplyEffects(command, applyName, effectsName, bagName, outcomeName, returnBagName)
    );

    const returnTs = `: Promise<${commandReturnTs(command)}>`;

    lines.push(`export async function ${command.name}(`);
    for (const p of command.params) {
        lines.push(`    ${callParam(p)},`);
    }
    lines.push(`    deps: ${depsName}`);
    lines.push(`)${returnTs} {`);

    lines.push(`    const bag: ${bagName} = {`);
    lines.push(`        id: uuid(),`);
    lines.push(`        timestamp: now(),`);
    lines.push(`        version: MODULE_VERSION,`);
    for (const p of command.params) {
        lines.push(`        ${p.name},`);
    }
    lines.push(`    };`);
    lines.push(`    let stage: JournalStage = 'beforeInit';`);
    lines.push(`    try {`);

    lines.push(
        ...emitJournalWrite([
            'stage',
            'module: MODULE',
            'command: COMMAND',
            'version: bag.version',
            'bag'
        ])
    );
    lines.push(``, `        stage = 'beforeChoose';`);

    for (const pin of command.init?.pins ?? []) {
        const method = pinMethodName(pin.name);
        lines.push(`        bag.${pin.name} = await ${functionsName}.${method}(bag, deps.lookups);`);
    }

    lines.push(
        ...emitJournalWrite([
            'stage',
            'module: MODULE',
            'command: COMMAND',
            'version: bag.version',
            'bag'
        ])
    );
    lines.push(
        ``,
        `        stage = 'beforeEffects';`,
        `        const outcome: ${outcomeName} = await ${functionsName}.choose(bag, deps.lookups, deps.gateways);`
    );
    lines.push(
        ...emitJournalWrite([
            'stage',
            'module: MODULE',
            'command: COMMAND',
            'version: bag.version',
            'bag',
            'outcome'
        ])
    );

    for (const outcome of command.choose.outcomes) {
        lines.push(`        if (outcome === '${outcome.name}') {`);
        lines.push(`            const returnBag = await ${applyName}(outcome, bag, deps.effects);`);

        for (const link of outcome.triggers?.targets ?? []) {
            const target = link.command.ref?.name ?? link.command.$refText;
            const targetCommand = model.commands.find((c) => c.name === target);
            if (!targetCommand) {
                continue;
            }
            const requiredParams = targetCommand.params.filter((p) => !p.optional);
            if (targetCommand.params.length === 0) {
                lines.push(`            await ${target}(deps);`);
            } else {
                if (requiredParams.length > 0) {
                    const fieldList = requiredParams.map((p) => `'${p.name}'`).join(', ');
                    lines.push(`            requireBagFields(bag, [${fieldList}] as const);`);
                }
                const args = targetCommand.params.map((p) => `bag.${p.name}`).join(', ');
                lines.push(`            await ${target}(${args}, deps);`);
            }
        }

        lines.push(`            stage = 'afterEffects';`);
        lines.push(
            ...emitJournalWrite(
                [
                    'stage',
                    'module: MODULE',
                    'command: COMMAND',
                    'version: bag.version',
                    'bag',
                    'outcome',
                    'returns: returnBag'
                ],
                '            '
            )
        );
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
            'version: bag.version',
            'bag',
            'error'
        ])
    );
    lines.push(`        throw error;`, `    }`, `}`, ``);

    return lines.join('\n');
}

function emitApplyEffects(
    command: Command,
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

    for (const outcome of command.choose.outcomes) {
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

function emitCommandReturn(match: ReturnType<typeof matchCommandReturn>): string[] {
    if (match.kind === 'value') {
        return [`            return returnBag.${match.effectName};`];
    }
    if (match.kind === 'props') {
        const fields = match.effectNames.map((name) => `${name}: returnBag.${name}`).join(', ');
        return [`            return { ${fields} };`];
    }
    return [`            return;`];
}

function commandReturnTs(command: Command): string {
    const match = matchCommandReturn(command);
    if (match.kind === 'none' || match.kind === 'error') {
        return 'void';
    }
    const effects = returningEffects(command);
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

function collectReturnMatchImports(command: Command): string[] {
    const names = new Set<string>();
    const match = matchCommandReturn(command);
    const effects = returningEffects(command);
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

export function emitQueryOrchestration(model: ModuleModel, query: Query): string {
    const queryPascal = pascal(query.name);
    const lookupsName = `${model.pascalName}Lookups`;
    const bagName = `${queryPascal}Bag`;
    const functionsName = `${query.name}Functions`;

    const returnImports = new Set<string>();
    for (const field of query.returnType.fields) {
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
        `import type { ${lookupsName} } from '../${model.name}Lookups.js';`,
        `import type { ${typeImportList.join(', ')} } from '../${model.name}Types.js';`,
        ``,
        `export type ${queryPascal}Deps = {`,
        `    lookups: ${lookupsName}`,
        `};`,
        ``,
        `export async function ${query.name}(`
    ];

    for (const p of query.params) {
        lines.push(`    ${callParam(p)},`);
    }
    lines.push(`    deps: ${queryPascal}Deps`);
    lines.push(`): Promise<${tsTypeBody(query.returnType)}> {`);
    lines.push(`    const bag: ${bagName} = {`);
    lines.push(`        id: uuid(),`);
    lines.push(`        timestamp: now(),`);
    for (const p of query.params) {
        lines.push(`        ${p.name},`);
    }
    lines.push(`    };`, ``);

    for (const pin of query.init?.pins ?? []) {
        lines.push(
            `    bag.${pin.name} = await ${functionsName}.${pinMethodName(pin.name)}(bag, deps.lookups);`
        );
    }

    lines.push(`    await ${functionsName}.query(bag, deps.lookups);`);
    const retFields = query.returnType.fields.map((f) => `${f.name}: bag.${f.name}!`).join(', ');
    lines.push(`    return { ${retFields} };`);
    lines.push(`}`, ``);

    return lines.join('\n');
}

export function emitHandwrittenCommandSkeleton(model: ModuleModel, command: Command): string {
    const cmdPascal = pascal(command.name);
    const iface = `${cmdPascal}Functions`;
    const functionsName = `${command.name}Functions`;
    const firstOutcome = command.choose.outcomes[0]?.name ?? 'success';

    const lines: string[] = [
        `import type { ${iface} } from '../generated/${model.name}/${functionsName}.js';`,
        ``,
        `export const ${functionsName}: ${iface} = {`
    ];

    for (const pin of command.init?.pins ?? []) {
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

    lines.push(`    async choose(_bag, _lookups, _gateways) {`);
    for (const set of command.choose.sets) {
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

    for (const pin of query.init?.pins ?? []) {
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

    lines.push(`    async query(_bag, _lookups) {`);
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
        `export async function replayBeforeEffects(`,
        `    records: JournalRecord[],`,
        `    effects: ${effectsName}`,
        `): Promise<void> {`,
        `    const successful = records.filter(`,
        `        (r) => r.stage === 'beforeEffects' && r.error === undefined && r.outcome !== undefined`,
        `    );`,
        ``,
        `    for (const record of successful) {`,
        `        const migrated = migrateBag(record.command, record.version, record.bag);`,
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
    _version: string,
    bag: object
): { command: string; bag: object } {
    return { command, bag };
}
`;
}

export { versionTypeSuffix };
