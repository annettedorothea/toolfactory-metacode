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
import { isGatewayStep, isSetField } from '../generated/ast.js';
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
    setFieldsOf,
    setMethodName,
    pinTsType,
    tsTypeBody,
    tsTypeFromExpr
} from './module-model.js';
import { collectNamedTypeRefs, type NamedTypeRef } from './ts-type.js';

export function emitModuleTypes(
    model: ModuleModel,
    commandVersions: Record<string, BagVersionEntry[]>
): string {
    const foreignImports = uniqueForeignTypeImports(collectModuleNamedTypes(model));
    const lines: string[] = [];
    for (const ref of foreignImports) {
        lines.push(
            `import type { ${ref.typeName} as ${pascal(ref.moduleName)}${ref.typeName} } from '../${ref.moduleName}/${ref.moduleName}Types.js';`
        );
    }
    if (foreignImports.length > 0) {
        lines.push(``);
    }
    for (const type of model.types) {
        lines.push(`export type ${type.name} = {`);
        for (const field of type.fields) {
            lines.push(
                `    ${field.name}${field.optional ? '?' : ''}: ${tsTypeFromExpr(field.type, model.name)}`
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
    const refs: NamedTypeRef[] = [];
    for (const field of fields) {
        refs.push(...collectNamedTypeRefs(field.type, model.name));
    }
    for (const returnType of returnTypes) {
        if (returnType) {
            refs.push(...collectNamedTypeRefs(returnType, model.name));
        }
    }
    const local = new Set<string>();
    const foreign = uniqueForeignTypeImports(refs);
    for (const ref of refs) {
        if (ref.local && model.types.some((t) => t.name === ref.typeName)) {
            local.add(ref.typeName);
        }
    }
    const lines: string[] = [];
    for (const ref of foreign) {
        lines.push(
            `import type { ${ref.typeName} as ${pascal(ref.moduleName)}${ref.typeName} } from '../${ref.moduleName}/${ref.moduleName}Types.js';`
        );
    }
    if (local.size > 0) {
        lines.push(`import type { ${[...local].join(', ')} } from './${model.name}Types.js';`);
    }
    if (lines.length > 0) {
        lines.push(``);
    }
    return lines;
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
        lines.push(`    ${positionalMethod(lookup, model.name)}`);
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
        lines.push(`    ${effectMethod(effect, model.name)}`);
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
        lines.push(`    ${positionalMethod(gateway, model.name)}`);
    }
    lines.push(`}`, ``);
    return lines.join('\n');
}

function fieldParam(field: Field, homeModule: string): string {
    return `${field.name}${field.optional ? '?' : ''}: ${tsTypeFromExpr(field.type, homeModule)}`;
}

function callParam(field: Field, homeModule: string): string {
    const ts = tsTypeFromExpr(field.type, homeModule);
    if (field.optional) {
        return `${field.name}: ${ts} | undefined`;
    }
    return `${field.name}: ${ts}`;
}

function positionalMethod(fn: LookupFunction | GatewayFunction, homeModule: string): string {
    const params = fn.params.map((p) => fieldParam(p, homeModule)).join(', ');
    return `${fn.name}(${params}): Promise<${tsTypeFromExpr(fn.returnType, homeModule)}>`;
}

function effectMethod(effect: EffectFunction, homeModule: string): string {
    const ret = effect.returnType ? tsTypeFromExpr(effect.returnType, homeModule) : 'void';
    if (effect.params.length === 0) {
        return `${effect.name}(): Promise<${ret}>`;
    }
    const argsType = `{ ${effect.params.map((p) => `${p.name}${p.optional ? '?' : ''}: ${tsTypeFromExpr(p.type, homeModule)}`).join('; ')} }`;
    return `${effect.name}(args: ${argsType}): Promise<${ret}>`;
}

export function emitCommandFunctionsInterface(model: ModuleModel, command: Command): string {
    const cmdPascal = pascal(command.name);
    const lookupsName = `${model.pascalName}Lookups`;
    const bagName = `${cmdPascal}Bag`;
    const outcomeName = `${cmdPascal}Outcome`;
    const iface = `${cmdPascal}Functions`;

    const lines: string[] = [
        `import type { ${lookupsName} } from './${model.name}Lookups.js';`,
        `import type { ${bagName}, ${outcomeName} } from './${model.name}Types.js';`,
        ``,
        `export interface ${iface} {`
    ];

    for (const pin of command.pins) {
        lines.push(
            `    ${pinMethodName(pin.name)}(bag: ${bagName}, lookups: ${lookupsName}): Promise<${pinTsType(pin, model.name)}>`
        );
    }
    for (const set of setFieldsOf(command)) {
        lines.push(
            `    ${setMethodName(set.name)}(bag: ${bagName}, lookups: ${lookupsName}): Promise<void>`
        );
    }
    lines.push(
        `    resolveOutcome(bag: ${bagName}, lookups: ${lookupsName}): Promise<${outcomeName}>`
    );
    lines.push(`}`, ``);
    return lines.join('\n');
}

export function emitQueryFunctionsInterface(model: ModuleModel, query: Query): string {
    const queryPascal = pascal(query.name);
    const lookupsName = `${model.pascalName}Lookups`;
    const bagName = `${queryPascal}Bag`;
    const iface = `${queryPascal}Functions`;
    const sets = setFieldsOf(query);
    const needsImports = query.pins.length > 0 || sets.length > 0;

    const lines: string[] = [];
    if (needsImports) {
        lines.push(
            `import type { ${lookupsName} } from './${model.name}Lookups.js';`,
            `import type { ${bagName} } from './${model.name}Types.js';`,
            ``
        );
    }
    lines.push(`export interface ${iface} {`);

    for (const pin of query.pins) {
        lines.push(
            `    ${pinMethodName(pin.name)}(bag: ${bagName}, lookups: ${lookupsName}): Promise<${pinTsType(pin, model.name)}>`
        );
    }
    for (const set of sets) {
        lines.push(
            `    ${setMethodName(set.name)}(bag: ${bagName}, lookups: ${lookupsName}): Promise<void>`
        );
    }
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
    const optionsName = `${cmdPascal}CallOptions`;
    const executeName = `execute${cmdPascal}`;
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

    const namedRefs = collectOrchestrationNamedTypes(command, model.name);
    const localTypeNames = new Set<string>([bagName, outcomeName]);
    for (const ref of namedRefs) {
        if (ref.local) {
            localTypeNames.add(ref.typeName);
        }
    }

    const modulesTypeName = `${model.pascalName}Modules`;
    const applyArgs = ['outcome', 'bag', 'deps.effects'].join(', ');

    const lines: string[] = [
        `import { APP_VERSION, type Journal, type JournalStage } from '../../journal/journal.js';`
    ];
    if (needsRequireBagFields) {
        lines.push(`import { requireBagFields } from '../../utils/requireBagFields.js';`);
    }
    lines.push(
        `import type { Runtime, SimulationFlag, DevExecuteFlag } from '../../utils/runtime.js';`,
        `import type { Spawn } from '../../utils/spawn.js';`,
        `import type { Transaction } from '../../utils/transaction.js';`,
        `import { ${functionsName} } from '../../../${model.name}/${functionsName}.js';`
    );
    for (const ref of uniqueForeignTypeImports(namedRefs)) {
        lines.push(
            `import type { ${ref.typeName} as ${pascal(ref.moduleName)}${ref.typeName} } from '../../${ref.moduleName}/${ref.moduleName}Types.js';`
        );
    }
    lines.push(
        `import type { ${modulesTypeName} } from '../${model.name}Api.js';`,
        `import type { ${lookupsName} } from '../${model.name}Lookups.js';`,
        `import type { ${effectsName} } from '../${model.name}Effects.js';`,
        `import type { ${gatewaysName} } from '../${model.name}Gateways.js';`,
        `import type { ${[...localTypeNames].join(', ')} } from '../${model.name}Types.js';`,
        `import { BAG_VERSION } from '../${model.name}Types.js';`
    );

    lines.push(
        ``,
        `const MODULE = '${model.name}';`,
        `const COMMAND = '${command.name}';`,
        ``,
        `export type ${depsName} = Runtime & SimulationFlag & DevExecuteFlag & {`,
        `    lookups: ${lookupsName}`,
        `    effects: ${effectsName}`,
        `    gateways: ${gatewaysName}`,
        `    journal: Journal`,
        `    spawn: Spawn`,
        `    transaction: Transaction`,
        `    modules: ${modulesTypeName}`,
        `};`,
        ``
    );

    lines.push(...emitCallOptionsType(optionsName, command.pins, model.name));

    const returnTs = `: Promise<${commandReturnTs(command)}>`;
    const runName = `run${cmdPascal}`;

    lines.push(`export async function ${command.name}(`);
    for (const p of command.params) {
        lines.push(`    ${callParam(p, model.name)},`);
    }
    lines.push(`    deps: ${depsName},`);
    lines.push(`    options?: ${optionsName}`);
    lines.push(`)${returnTs} {`);

    lines.push(`    const bag: ${bagName} = {`);
    lines.push(`        id: options?.id ?? deps.uuid(),`);
    lines.push(`        timestamp: options?.timestamp ?? deps.now(),`);
    lines.push(`        bagVersion: BAG_VERSION,`);
    for (const p of command.params) {
        lines.push(`        ${p.name},`);
    }
    lines.push(`    };`);
    lines.push(...emitApplyPinOptions(command.pins));
    lines.push(`    return ${executeName}(bag, deps);`, `}`, ``);

    lines.push(`export async function ${executeName}(`);
    lines.push(`    bag: ${bagName},`);
    lines.push(`    deps: ${depsName}`);
    lines.push(`)${returnTs} {`);
    lines.push(
        `    return deps.transaction.run('${model.name}.${command.name}', () => ${runName}(bag, deps));`
    );
    lines.push(`}`, ``);

    lines.push(`async function ${runName}(`);
    lines.push(`    bag: ${bagName},`);
    lines.push(`    deps: ${depsName}`);
    lines.push(`)${returnTs} {`);
    lines.push(`    let stage: JournalStage = 'beforePins';`);
    lines.push(`    let outcome: ${outcomeName};`);
    lines.push(`    try {`);
    lines.push(
        ...emitJournalWrite([
            'stage',
            'module: MODULE',
            'command: COMMAND',
            'bagVersion: bag.bagVersion',
            'appVersion: APP_VERSION',
            'simulation: deps.simulation',
            'devExecute: deps.devExecute',
            'bag'
        ])
    );
    lines.push(``, `        stage = 'beforeResolve';`);
    for (const pin of command.pins) {
        const method = pinMethodName(pin.name);
        lines.push(`        if (bag.${pin.name} === undefined) {`);
        lines.push(
            `            bag.${pin.name} = await ${functionsName}.${method}(bag, deps.lookups);`
        );
        lines.push(`        }`);
    }
    lines.push(
        ...emitJournalWrite([
            'stage',
            'module: MODULE',
            'command: COMMAND',
            'bagVersion: bag.bagVersion',
            'appVersion: APP_VERSION',
            'simulation: deps.simulation',
            'devExecute: deps.devExecute',
            'bag'
        ])
    );
    lines.push(``);
    lines.push(...emitOperationSteps(command, functionsName, '        '));
    lines.push(
        ``,
        `        stage = 'afterResolve';`,
        `        outcome = await ${functionsName}.resolveOutcome(bag, deps.lookups);`
    );
    lines.push(
        ...emitJournalWrite([
            'stage',
            'module: MODULE',
            'command: COMMAND',
            'bagVersion: bag.bagVersion',
            'appVersion: APP_VERSION',
            'simulation: deps.simulation',
            'devExecute: deps.devExecute',
            'bag',
            'outcome'
        ])
    );
    lines.push(`        await ${applyName}(${applyArgs});`);
    lines.push(`        stage = 'beforeReturn';`);
    lines.push(
        ...emitJournalWrite([
            'stage',
            'module: MODULE',
            'command: COMMAND',
            'bagVersion: bag.bagVersion',
            'appVersion: APP_VERSION',
            'simulation: deps.simulation',
            'devExecute: deps.devExecute',
            'bag',
            'outcome'
        ])
    );
    for (const outcomeNode of command.outcomes) {
        const followUps = [
            ...emitOutcomeCalls(outcomeNode, '            '),
            ...emitOutcomeSpawns(outcomeNode, '            ')
        ];
        if (followUps.length === 0) {
            continue;
        }
        lines.push(`        if (outcome === '${outcomeNode.name}') {`);
        lines.push(...followUps);
        lines.push(`        }`);
    }

    lines.push(`    } catch (error) {`);
    lines.push(`        try {`);
    lines.push(
        ...emitJournalWrite(
            [
                'stage',
                'module: MODULE',
                'command: COMMAND',
                'bagVersion: bag.bagVersion',
                'appVersion: APP_VERSION',
                'simulation: deps.simulation',
                'devExecute: deps.devExecute',
                'bag',
                'error'
            ],
            '            '
        )
    );
    lines.push(`        } catch {`);
    lines.push(`        }`);
    lines.push(`        throw error;`, `    }`);

    for (const outcomeNode of command.outcomes) {
        lines.push(`    if (outcome === '${outcomeNode.name}') {`);
        lines.push(...emitCommandReturn(returnMatch));
        lines.push(`    }`);
    }
    lines.push(
        `    const _exhaustive: never = outcome;`,
        `    throw new Error(\`Unhandled outcome '\${_exhaustive}'\`);`,
        `}`,
        ``
    );

    lines.push(...emitApplyEffects(command, applyName, effectsName, bagName, outcomeName));

    return lines.join('\n');
}

function emitCallOptionsType(
    optionsName: string,
    pins: Command['pins'] | Query['pins'],
    homeModule: string
): string[] {
    const lines: string[] = [
        `export type ${optionsName} = {`,
        `    id?: string`,
        `    timestamp?: string`
    ];
    if (pins.length > 0) {
        lines.push(`    pins?: {`);
        for (const pin of pins) {
            lines.push(`        ${pin.name}?: ${pinTsType(pin, homeModule)}`);
        }
        lines.push(`    }`);
    }
    lines.push(`};`, ``);
    return lines;
}

function emitApplyPinOptions(pins: Command['pins'] | Query['pins']): string[] {
    if (pins.length === 0) {
        return [];
    }
    const lines: string[] = [`    if (options?.pins) {`];
    for (const pin of pins) {
        lines.push(`        if (options.pins.${pin.name} !== undefined) {`);
        lines.push(`            bag.${pin.name} = options.pins.${pin.name};`);
        lines.push(`        }`);
    }
    lines.push(`    }`);
    return lines;
}

function emitEffectCalls(bindings: EffectBinding[], effectsExpr: string, indent: string): string[] {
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
    const effectBindings = command.outcomes.flatMap((outcome) => outcome.effects);
    const usesEffects = effectBindings.length > 0;
    const usesBag = effectBindings.some(
        (binding) => Boolean(binding.bagName) || (binding.effect.ref?.params.length ?? 0) > 0
    );
    const bagParam = usesBag ? `bag: ${bagName}` : `_bag: ${bagName}`;
    const effectsParam = usesEffects ? `effects: ${effectsName}` : `_effects: ${effectsName}`;
    const lines: string[] = [
        `export async function ${applyName}(outcome: ${outcomeName}, ${bagParam}, ${effectsParam}): Promise<void> {`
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

function emitOperationSteps(op: Command | Query, functionsName: string, indent: string): string[] {
    const lines: string[] = [];
    for (const step of op.steps) {
        if (isSetField(step)) {
            lines.push(
                `${indent}await ${functionsName}.${setMethodName(step.name)}(bag, deps.lookups);`
            );
            continue;
        }
        if (!isGatewayStep(step)) {
            continue;
        }
        const gateway = step.gateway.ref;
        if (!gateway) {
            continue;
        }
        lines.push(`${indent}if (deps.simulation) {`);
        lines.push(`${indent}    if (bag.${step.bagName} === undefined) {`);
        lines.push(
            `${indent}        throw new Error('simulation: missing gateway stub ${step.bagName}');`
        );
        lines.push(`${indent}    }`);
        lines.push(`${indent}} else {`);
        lines.push(`${indent}    if (bag.${step.bagName} !== undefined) {`);
        lines.push(
            `${indent}        throw new Error('gateway stub present but simulation is off: ${step.bagName}');`
        );
        lines.push(`${indent}    }`);
        const args = gateway.params
            .map((p) => (p.optional ? `bag.${p.name}` : `bag.${p.name}!`))
            .join(', ');
        lines.push(
            `${indent}    bag.${step.bagName} = await deps.gateways.${gateway.name}(${args});`
        );
        lines.push(`${indent}}`);
    }
    return lines;
}

function emitCommandReturn(match: ReturnType<typeof matchCommandReturn>): string[] {
    if (match.kind === 'props') {
        const fields = match.fieldNames.map((name) => `${name}: bag.${name}!`).join(', ');
        return [`            return { ${fields} };`];
    }
    return [`            return;`];
}

function collectCallTargets(command: Command): Command[] {
    const byKey = new Map<string, Command>();
    for (const outcome of command.outcomes) {
        for (const followTarget of outcome.call?.targets ?? []) {
            const target = followTarget.command.ref;
            if (target) {
                byKey.set(`${target.$container.name}.${target.name}`, target);
            }
        }
        for (const followTarget of outcome.spawn?.targets ?? []) {
            const target = followTarget.command.ref;
            if (target) {
                byKey.set(`${target.$container.name}.${target.name}`, target);
            }
        }
    }
    return [...byKey.values()];
}

function collectRegistryModules(model: ModuleModel): string[] {
    const mods = new Set<string>([model.name]);
    for (const command of model.commands) {
        for (const target of collectCallTargets(command)) {
            mods.add(target.$container.name);
        }
    }
    return [...mods];
}

function emitFollowParamsObject(target: Command): string {
    if (target.params.length === 0) {
        return '{}';
    }
    const fields = target.params
        .map((p) => (p.optional ? `${p.name}: bag.${p.name}` : `${p.name}: bag.${p.name}!`))
        .join(', ');
    return `{ ${fields} }`;
}

function emitOutcomeCalls(outcome: On, indent: string): string[] {
    const lines: string[] = [];
    for (const followTarget of outcome.call?.targets ?? []) {
        const target = followTarget.command.ref;
        if (!target) {
            continue;
        }
        const mod = target.$container.name;
        lines.push(
            `${indent}await deps.modules.${mod}.${target.name}(${emitFollowParamsObject(target)});`
        );
    }
    return lines;
}

function emitOutcomeSpawns(outcome: On, indent: string): string[] {
    const lines: string[] = [];
    for (const followTarget of outcome.spawn?.targets ?? []) {
        const target = followTarget.command.ref;
        if (!target) {
            continue;
        }
        const mod = target.$container.name;
        lines.push(
            `${indent}deps.spawn(() => deps.modules.${mod}.${target.name}(${emitFollowParamsObject(target)}));`
        );
    }
    return lines;
}

function commandReturnTs(command: Command): string {
    const match = matchCommandReturn(command);
    if (match.kind === 'none' || match.kind === 'error' || !command.returnType) {
        return 'void';
    }
    const home = command.$container.name;
    return tsTypeFromExpr(command.returnType, home);
}

function collectCommandNamedTypes(command: Command, homeModule: string): NamedTypeRef[] {
    const refs: NamedTypeRef[] = [];
    for (const param of command.params) {
        refs.push(...collectNamedTypeRefs(param.type, homeModule));
    }
    for (const pin of command.pins) {
        if (pin.type) {
            refs.push(...collectNamedTypeRefs(pin.type, homeModule));
        }
    }
    for (const step of command.steps) {
        if (isSetField(step)) {
            refs.push(...collectNamedTypeRefs(step.type, homeModule));
        } else if (isGatewayStep(step)) {
            refs.push(...collectNamedTypeRefs(step.bagType, homeModule));
        }
    }
    if (command.returnType) {
        refs.push(...collectNamedTypeRefs(command.returnType, homeModule));
    }
    for (const outcome of command.outcomes) {
        for (const binding of outcome.effects) {
            if (binding.bagType) {
                refs.push(...collectNamedTypeRefs(binding.bagType, homeModule));
            }
        }
    }
    return refs;
}

function collectOrchestrationNamedTypes(command: Command, homeModule: string): NamedTypeRef[] {
    const refs: NamedTypeRef[] = [];
    for (const param of command.params) {
        refs.push(...collectNamedTypeRefs(param.type, homeModule));
    }
    if (command.returnType) {
        refs.push(...collectNamedTypeRefs(command.returnType, homeModule));
    }
    return refs;
}

function uniqueForeignTypeImports(refs: NamedTypeRef[]): NamedTypeRef[] {
    const seen = new Set<string>();
    const out: NamedTypeRef[] = [];
    for (const ref of refs) {
        if (ref.local) {
            continue;
        }
        const key = `${ref.moduleName}.${ref.typeName}`;
        if (seen.has(key)) {
            continue;
        }
        seen.add(key);
        out.push(ref);
    }
    return out;
}

function collectModuleNamedTypes(model: ModuleModel): NamedTypeRef[] {
    const refs: NamedTypeRef[] = [];
    for (const type of model.types) {
        for (const field of type.fields) {
            refs.push(...collectNamedTypeRefs(field.type, model.name));
        }
    }
    for (const command of model.commands) {
        refs.push(...collectCommandNamedTypes(command, model.name));
    }
    for (const query of model.queries) {
        for (const param of query.params) {
            refs.push(...collectNamedTypeRefs(param.type, model.name));
        }
        for (const pin of query.pins) {
            if (pin.type) {
                refs.push(...collectNamedTypeRefs(pin.type, model.name));
            }
        }
        for (const step of query.steps) {
            if (isSetField(step)) {
                refs.push(...collectNamedTypeRefs(step.type, model.name));
            } else if (isGatewayStep(step)) {
                refs.push(...collectNamedTypeRefs(step.bagType, model.name));
            }
        }
        for (const field of query.returnType.fields) {
            refs.push(...collectNamedTypeRefs(field.type, model.name));
        }
    }
    for (const lookup of model.lookups) {
        for (const param of lookup.params) {
            refs.push(...collectNamedTypeRefs(param.type, model.name));
        }
        refs.push(...collectNamedTypeRefs(lookup.returnType, model.name));
    }
    for (const effect of model.effects) {
        for (const param of effect.params) {
            refs.push(...collectNamedTypeRefs(param.type, model.name));
        }
        if (effect.returnType) {
            refs.push(...collectNamedTypeRefs(effect.returnType, model.name));
        }
    }
    for (const gateway of model.gateways) {
        for (const param of gateway.params) {
            refs.push(...collectNamedTypeRefs(param.type, model.name));
        }
        refs.push(...collectNamedTypeRefs(gateway.returnType, model.name));
    }
    return refs;
}

export function emitQueryOrchestration(model: ModuleModel, query: Query): string {
    const queryPascal = pascal(query.name);
    const lookupsName = `${model.pascalName}Lookups`;
    const gatewaysName = `${model.pascalName}Gateways`;
    const bagName = `${queryPascal}Bag`;
    const functionsName = `${query.name}Functions`;
    const depsName = `${queryPascal}Deps`;
    const optionsName = `${queryPascal}CallOptions`;
    const executeName = `execute${queryPascal}`;

    const namedRefs: NamedTypeRef[] = [];
    for (const param of query.params) {
        namedRefs.push(...collectNamedTypeRefs(param.type, model.name));
    }
    for (const pin of query.pins) {
        if (pin.type) {
            namedRefs.push(...collectNamedTypeRefs(pin.type, model.name));
        }
    }
    for (const step of query.steps) {
        if (isSetField(step)) {
            namedRefs.push(...collectNamedTypeRefs(step.type, model.name));
        }
    }
    for (const field of query.returnType.fields) {
        namedRefs.push(...collectNamedTypeRefs(field.type, model.name));
    }

    const localTypeNames = new Set<string>([bagName]);
    for (const ref of namedRefs) {
        if (ref.local) {
            localTypeNames.add(ref.typeName);
        }
    }

    const needsFunctions = query.pins.length > 0 || setFieldsOf(query).length > 0;
    const returnTs = `Promise<${tsTypeBody(query.returnType, model.name)}>`;
    const retFields = query.returnType.fields.map((f) => `${f.name}: bag.${f.name}!`).join(', ');

    const lines: string[] = [
        `import { APP_VERSION, type Journal, type JournalStage } from '../../journal/journal.js';`,
        `import type { Runtime, SimulationFlag, DevExecuteFlag } from '../../utils/runtime.js';`
    ];
    if (needsFunctions) {
        lines.push(
            `import { ${functionsName} } from '../../../${model.name}/${functionsName}.js';`
        );
    }
    for (const ref of uniqueForeignTypeImports(namedRefs)) {
        lines.push(
            `import type { ${ref.typeName} as ${pascal(ref.moduleName)}${ref.typeName} } from '../../${ref.moduleName}/${ref.moduleName}Types.js';`
        );
    }
    lines.push(
        `import type { ${gatewaysName} } from '../${model.name}Gateways.js';`,
        `import type { ${lookupsName} } from '../${model.name}Lookups.js';`,
        `import type { ${[...localTypeNames].join(', ')} } from '../${model.name}Types.js';`,
        `import { BAG_VERSION } from '../${model.name}Types.js';`,
        ``,
        `const MODULE = '${model.name}';`,
        `const QUERY = '${query.name}';`,
        ``,
        `export type ${depsName} = Runtime & SimulationFlag & DevExecuteFlag & {`,
        `    lookups: ${lookupsName}`,
        `    gateways: ${gatewaysName}`,
        `    journal: Journal`,
        `};`,
        ``
    );

    lines.push(...emitCallOptionsType(optionsName, query.pins, model.name));

    lines.push(`export async function ${query.name}(`);
    for (const p of query.params) {
        lines.push(`    ${callParam(p, model.name)},`);
    }
    lines.push(`    deps: ${depsName},`);
    lines.push(`    options?: ${optionsName}`);
    lines.push(`): ${returnTs} {`);
    lines.push(`    const bag: ${bagName} = {`);
    lines.push(`        id: options?.id ?? deps.uuid(),`);
    lines.push(`        timestamp: options?.timestamp ?? deps.now(),`);
    lines.push(`        bagVersion: BAG_VERSION,`);
    for (const p of query.params) {
        lines.push(`        ${p.name},`);
    }
    lines.push(`    };`);
    lines.push(...emitApplyPinOptions(query.pins));
    lines.push(`    return ${executeName}(bag, deps);`, `}`, ``);

    lines.push(`export async function ${executeName}(`);
    lines.push(`    bag: ${bagName},`);
    lines.push(`    deps: ${depsName}`);
    lines.push(`): ${returnTs} {`);
    lines.push(`    let stage: JournalStage = 'beforePins';`);
    lines.push(`    try {`);
    lines.push(
        ...emitJournalWrite([
            'stage',
            'module: MODULE',
            'query: QUERY',
            'bagVersion: bag.bagVersion',
            'appVersion: APP_VERSION',
            'simulation: deps.simulation',
            'devExecute: deps.devExecute',
            'bag'
        ])
    );
    lines.push(``, `        stage = 'beforeResolve';`);
    for (const pin of query.pins) {
        lines.push(`        if (bag.${pin.name} === undefined) {`);
        lines.push(
            `            bag.${pin.name} = await ${functionsName}.${pinMethodName(pin.name)}(bag, deps.lookups);`
        );
        lines.push(`        }`);
    }
    lines.push(``);
    lines.push(...emitOperationSteps(query, functionsName, '        '));
    lines.push(``, `        stage = 'beforeReturn';`);
    lines.push(
        ...emitJournalWrite([
            'stage',
            'module: MODULE',
            'query: QUERY',
            'bagVersion: bag.bagVersion',
            'appVersion: APP_VERSION',
            'simulation: deps.simulation',
            'devExecute: deps.devExecute',
            'bag'
        ])
    );
    lines.push(`        return { ${retFields} };`);
    lines.push(`    } catch (error) {`);
    lines.push(
        ...emitJournalWrite([
            'stage',
            'module: MODULE',
            'query: QUERY',
            'bagVersion: bag.bagVersion',
            'appVersion: APP_VERSION',
            'simulation: deps.simulation',
            'devExecute: deps.devExecute',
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
        const ts = pinTsType(pin, model.name);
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

    for (const set of setFieldsOf(command)) {
        const ts = tsTypeFromExpr(set.type, model.name);
        const stub =
            ts === 'string'
                ? `''`
                : ts === 'boolean'
                  ? `false`
                  : ts === 'number'
                    ? `0`
                    : `undefined as never`;
        lines.push(`    async ${setMethodName(set.name)}(_bag, _lookups) {`);
        lines.push(`        _bag.${set.name} = ${stub};`);
        lines.push(`    },`, ``);
    }

    lines.push(`    async resolveOutcome(_bag, _lookups) {`);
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
        const ts = pinTsType(pin, model.name);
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

    const querySets = setFieldsOf(query);
    for (let i = 0; i < querySets.length; i++) {
        const set = querySets[i]!;
        const ts = tsTypeFromExpr(set.type, model.name);
        const stub = ts.endsWith('[]')
            ? `[]`
            : ts === 'string'
              ? `''`
              : ts === 'boolean'
                ? `false`
                : `undefined as never`;
        const comma = i < querySets.length - 1 ? ',' : '';
        lines.push(`    async ${setMethodName(set.name)}(_bag, _lookups) {`);
        lines.push(`        _bag.${set.name} = ${stub};`);
        lines.push(`    }${comma}`, ``);
    }
    lines.push(`};`, ``);
    return lines.join('\n');
}

export function emitModuleApi(model: ModuleModel): string {
    const apiName = `${model.pascalName}Api`;
    const modulesName = `${model.pascalName}Modules`;
    const depsName = `${model.pascalName}DispatchDeps`;
    const createName = `create${model.pascalName}Api`;
    const registryModules = collectRegistryModules(model);

    const lines: string[] = [];
    for (const mod of registryModules) {
        if (mod === model.name) {
            continue;
        }
        lines.push(`import type { ${pascal(mod)}Api } from '../${mod}/${mod}Api.js';`);
    }
    for (const command of model.commands) {
        const optionsName = `${pascal(command.name)}CallOptions`;
        lines.push(
            `import { ${command.name}, type ${optionsName} } from './commands/${command.name}.js';`
        );
    }
    for (const query of model.queries) {
        const optionsName = `${pascal(query.name)}CallOptions`;
        lines.push(
            `import { ${query.name}, type ${optionsName} } from './queries/${query.name}.js';`
        );
    }
    lines.push(`import type { ${depsName} } from './dispatch.js';`);

    const apiTypeRefs: NamedTypeRef[] = [];
    for (const command of model.commands) {
        for (const param of command.params) {
            apiTypeRefs.push(...collectNamedTypeRefs(param.type, model.name));
        }
        if (command.returnType) {
            apiTypeRefs.push(...collectNamedTypeRefs(command.returnType, model.name));
        }
    }
    for (const query of model.queries) {
        for (const param of query.params) {
            apiTypeRefs.push(...collectNamedTypeRefs(param.type, model.name));
        }
        for (const field of query.returnType.fields) {
            apiTypeRefs.push(...collectNamedTypeRefs(field.type, model.name));
        }
    }
    for (const ref of uniqueForeignTypeImports(apiTypeRefs)) {
        lines.push(
            `import type { ${ref.typeName} as ${pascal(ref.moduleName)}${ref.typeName} } from '../${ref.moduleName}/${ref.moduleName}Types.js';`
        );
    }
    const localTypes = new Set(apiTypeRefs.filter((ref) => ref.local).map((ref) => ref.typeName));
    if (localTypes.size > 0) {
        lines.push(`import type { ${[...localTypes].join(', ')} } from './${model.name}Types.js';`);
    }

    lines.push(``, `export type ${apiName} = {`);
    for (const command of model.commands) {
        const optionsName = `${pascal(command.name)}CallOptions`;
        const paramsType = apiParamsType(command.params, model.name);
        const ret = commandReturnTs(command);
        lines.push(
            `    ${command.name}(params: ${paramsType}, options?: ${optionsName}): Promise<${ret}>`
        );
    }
    for (const query of model.queries) {
        const optionsName = `${pascal(query.name)}CallOptions`;
        const paramsType = apiParamsType(query.params, model.name);
        const ret = tsTypeBody(query.returnType, model.name);
        lines.push(
            `    ${query.name}(params: ${paramsType}, options?: ${optionsName}): Promise<${ret}>`
        );
    }
    lines.push(`};`, ``);

    lines.push(`export type ${modulesName} = {`);
    for (const mod of registryModules) {
        const api = mod === model.name ? apiName : `${pascal(mod)}Api`;
        lines.push(`    ${mod}: ${api}`);
    }
    lines.push(`};`, ``);

    lines.push(`export function ${createName}(deps: ${depsName}): ${apiName} {`);
    lines.push(`    return {`);
    for (const command of model.commands) {
        const args = command.params.map((p) => `params.${p.name}`).join(', ');
        if (command.params.length === 0) {
            lines.push(
                `        ${command.name}: (_params, options) => ${command.name}(deps, options),`
            );
        } else {
            lines.push(
                `        ${command.name}: (params, options) => ${command.name}(${args}, deps, options),`
            );
        }
    }
    for (const query of model.queries) {
        const args = query.params.map((p) => `params.${p.name}`).join(', ');
        if (query.params.length === 0) {
            lines.push(
                `        ${query.name}: (_params, options) => ${query.name}(deps, options),`
            );
        } else {
            lines.push(
                `        ${query.name}: (params, options) => ${query.name}(${args}, deps, options),`
            );
        }
    }
    lines.push(`    };`, `}`, ``);

    return lines.join('\n');
}

function apiParamsType(params: Field[], homeModule: string): string {
    if (params.length === 0) {
        return 'Record<string, never>';
    }
    return `{ ${params.map((p) => `${p.name}${p.optional ? '?' : ''}: ${tsTypeFromExpr(p.type, homeModule)}`).join('; ')} }`;
}

export function emitModuleDispatch(model: ModuleModel): string {
    const lookupsName = `${model.pascalName}Lookups`;
    const effectsName = `${model.pascalName}Effects`;
    const gatewaysName = `${model.pascalName}Gateways`;
    const depsName = `${model.pascalName}DispatchDeps`;
    const modulesName = `${model.pascalName}Modules`;
    const hasCommands = model.commands.length > 0;

    const lines: string[] = [
        `import type { Journal } from '../journal/journal.js';`,
        `import type { Runtime, SimulationFlag, DevExecuteFlag } from '../utils/runtime.js';`
    ];
    if (hasCommands) {
        lines.push(`import type { Spawn } from '../utils/spawn.js';`);
        lines.push(`import type { Transaction } from '../utils/transaction.js';`);
    }
    lines.push(
        `import type { ${modulesName} } from './${model.name}Api.js';`,
        `import type { ${lookupsName} } from './${model.name}Lookups.js';`,
        `import type { ${gatewaysName} } from './${model.name}Gateways.js';`
    );
    if (hasCommands) {
        lines.push(`import type { ${effectsName} } from './${model.name}Effects.js';`);
    }

    for (const command of model.commands) {
        const cmdPascal = pascal(command.name);
        lines.push(
            `import { execute${cmdPascal} } from './commands/${command.name}.js';`,
            `import type { ${cmdPascal}Bag } from './${model.name}Types.js';`
        );
    }
    for (const query of model.queries) {
        const queryPascal = pascal(query.name);
        lines.push(
            `import { execute${queryPascal} } from './queries/${query.name}.js';`,
            `import type { ${queryPascal}Bag } from './${model.name}Types.js';`
        );
    }

    lines.push(
        ``,
        `export type ${depsName} = Runtime & SimulationFlag & DevExecuteFlag & {`,
        `    lookups: ${lookupsName}`
    );
    if (hasCommands) {
        lines.push(`    effects: ${effectsName}`);
    }
    lines.push(`    gateways: ${gatewaysName}`, `    journal: Journal`);
    if (hasCommands) {
        lines.push(`    spawn: Spawn`);
        lines.push(`    transaction: Transaction`);
    }
    lines.push(`    modules: ${modulesName}`);
    lines.push(`};`, ``);

    lines.push(
        `export async function dispatch(`,
        `    op: string,`,
        `    bag: unknown,`,
        `    deps: ${depsName}`,
        `): Promise<unknown> {`
    );
    for (const command of model.commands) {
        const cmdPascal = pascal(command.name);
        lines.push(`    if (op === '${command.name}') {`);
        lines.push(`        return execute${cmdPascal}(bag as ${cmdPascal}Bag, deps);`);
        lines.push(`    }`);
    }
    for (const query of model.queries) {
        const queryPascal = pascal(query.name);
        lines.push(`    if (op === '${query.name}') {`);
        lines.push(`        return execute${queryPascal}(bag as ${queryPascal}Bag, deps);`);
        lines.push(`    }`);
    }
    lines.push(`    throw new Error(\`No dispatch handler for '\${op}'\`);`, `}`, ``);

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

    const replayParams = ['records: JournalRecord[]', `effects: ${effectsName}`].join(', ');

    lines.push(
        ``,
        `export async function replayAfterResolve(${replayParams}): Promise<void> {`,
        `    const MODULE = '${model.name}';`,
        `    const failedIds = new Set(`,
        `        records`,
        `            .filter((r) => r.error !== undefined && typeof (r.bag as { id?: unknown }).id === 'string')`,
        `            .map((r) => (r.bag as { id: string }).id)`,
        `    );`,
        `    const committedIds = new Set(`,
        `        records`,
        `            .filter(`,
        `                (r) =>`,
        `                    r.stage === 'beforeReturn' &&`,
        `                    r.module === MODULE &&`,
        `                    r.error === undefined &&`,
        `                    typeof (r.bag as { id?: unknown }).id === 'string'`,
        `            )`,
        `            .map((r) => (r.bag as { id: string }).id)`,
        `            .filter((id) => !failedIds.has(id))`,
        `    );`,
        `    const successful = records.filter(`,
        `        (r) =>`,
        `            r.stage === 'afterResolve' &&`,
        `            r.module === MODULE &&`,
        `            r.command !== undefined &&`,
        `            r.error === undefined &&`,
        `            r.outcome !== undefined &&`,
        `            typeof (r.bag as { id?: unknown }).id === 'string' &&`,
        `            committedIds.has((r.bag as { id: string }).id)`,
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
