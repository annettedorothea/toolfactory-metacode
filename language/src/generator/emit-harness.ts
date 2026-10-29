import type { EffectFunction } from '../generated/ast.js';
import { type ModuleModel, pascal, tsTypeFromExpr } from './module-model.js';

/**
 * In-memory test harness. Effect returns are built from args when field names match.
 * Views default to empty/false; seed via options.categories when a has* view exists.
 */
export function emitTestHarness(model: ModuleModel): string {
    const viewsName = `${model.pascalName}Views`;
    const effectsName = `${model.pascalName}Effects`;
    const harnessName = `create${model.pascalName}TestHarness`;
    const typeNames = model.types.map((t) => t.name);

    const lines: string[] = [
        `import {`,
        `    clearJournal,`,
        `    createSpyJournal,`,
        `    journalStages,`,
        `    type SpyJournal`,
        `} from '../../journal/testHelpers.js';`
    ];

    for (const op of model.operations) {
        lines.push(`import { ${op.name} } from '../operations/${op.name}.js';`);
    }
    for (const read of model.reads) {
        lines.push(`import { ${read.name} } from '../reads/${read.name}.js';`);
    }
    lines.push(`import type { ${effectsName}, ${viewsName} } from '../${model.name}Ports.js';`);
    if (typeNames.length > 0) {
        lines.push(`import type { ${typeNames.join(', ')} } from '../${model.name}Types.js';`);
    }
    lines.push(``);

    lines.push(`export type ${model.pascalName}EffectCalls = {`);
    for (const effect of model.effects) {
        if (effect.params.length === 0) {
            lines.push(`    ${effect.name}: number`);
        } else {
            lines.push(
                `    ${effect.name}: Array<Parameters<${effectsName}['${effect.name}']>[0]>`
            );
        }
    }
    lines.push(`};`, ``);

    lines.push(`export type ${model.pascalName}TestHarness = {`);
    lines.push(`    views: ${viewsName}`);
    lines.push(`    effects: ${effectsName} & { calls: ${model.pascalName}EffectCalls }`);
    lines.push(`    journal: SpyJournal`);
    lines.push(`    store: { categories: Set<string>; items: Record<string, unknown>[] }`);
    for (const op of model.operations) {
        const params = op.params.map((p) => `${p.name}: ${tsTypeFromExpr(p.type)}`).join(', ');
        lines.push(`    ${op.name}: (${params}) => ReturnType<typeof ${op.name}>`);
    }
    for (const read of model.reads) {
        const params = read.params.map((p) => `${p.name}: ${tsTypeFromExpr(p.type)}`).join(', ');
        lines.push(`    ${read.name}: (${params}) => ReturnType<typeof ${read.name}>`);
    }
    lines.push(`    journalStages: (operation: string) => ReturnType<typeof journalStages>`);
    lines.push(`    clearJournal: () => void`);
    lines.push(`};`, ``);

    lines.push(`export type ${model.pascalName}TestHarnessOptions = {`);
    lines.push(`    categories?: string[]`);
    lines.push(`};`, ``);

    lines.push(
        `export function ${harnessName}(options: ${model.pascalName}TestHarnessOptions = {}): ${model.pascalName}TestHarness {`
    );
    lines.push(`    const store = {`);
    lines.push(`        categories: new Set(options.categories ?? []),`);
    lines.push(`        items: [] as Record<string, unknown>[]`);
    lines.push(`    };`, ``);

    lines.push(`    const calls: ${model.pascalName}EffectCalls = {`);
    for (const effect of model.effects) {
        if (effect.params.length === 0) {
            lines.push(`        ${effect.name}: 0,`);
        } else {
            lines.push(`        ${effect.name}: [],`);
        }
    }
    lines.push(`    };`, ``);

    lines.push(`    const views: ${viewsName} = {`);
    for (const view of model.views) {
        const params = view.params.map((p) => p.name).join(', ');
        const ret = tsTypeFromExpr(view.returnType);
        if (view.name.startsWith('has') && ret === 'boolean' && view.params[0]) {
            lines.push(`        async ${view.name}(${params}) {`);
            lines.push(`            return store.categories.has(${view.params[0].name});`);
            lines.push(`        },`);
        } else if (ret.endsWith('[]')) {
            lines.push(`        async ${view.name}(${params}) {`);
            if (view.params[0]) {
                lines.push(
                    `            return store.items.filter(item => item.categoryId === ${view.params[0]!.name}) as ${ret};`
                );
            } else {
                lines.push(`            return store.items as ${ret};`);
            }
            lines.push(`        },`);
        } else if (ret === 'boolean') {
            lines.push(`        async ${view.name}(${params}) {`);
            lines.push(`            return false;`);
            lines.push(`        },`);
        } else {
            lines.push(`        async ${view.name}(${params}) {`);
            lines.push(`            return undefined as never;`);
            lines.push(`        },`);
        }
    }
    lines.push(`    };`, ``);

    lines.push(`    const effects: ${effectsName} & { calls: ${model.pascalName}EffectCalls } = {`);
    lines.push(`        calls,`);
    for (const effect of model.effects) {
        lines.push(...emitEffectImpl(effect));
    }
    lines.push(`    };`, ``);

    lines.push(`    const journal = createSpyJournal();`);
    lines.push(`    const deps = { views, effects, journal };`, ``);

    lines.push(`    return {`);
    lines.push(`        store,`);
    lines.push(`        views,`);
    lines.push(`        effects,`);
    lines.push(`        journal,`);
    for (const op of model.operations) {
        if (op.params.length === 0) {
            lines.push(`        ${op.name}: () => ${op.name}(deps),`);
        } else {
            const args = op.params.map((p) => p.name).join(', ');
            lines.push(`        ${op.name}: (${args}) => ${op.name}(${args}, deps),`);
        }
    }
    for (const read of model.reads) {
        if (read.params.length === 0) {
            lines.push(`        ${read.name}: () => ${read.name}({ views }),`);
        } else {
            const args = read.params.map((p) => p.name).join(', ');
            lines.push(`        ${read.name}: (${args}) => ${read.name}(${args}, { views }),`);
        }
    }
    lines.push(`        journalStages: operation => journalStages(journal, operation),`);
    lines.push(`        clearJournal: () => clearJournal(journal)`);
    lines.push(`    };`);
    lines.push(`}`, ``);

    void pascal;
    return lines.join('\n');
}

function emitEffectImpl(effect: EffectFunction): string[] {
    const lines: string[] = [];
    if (effect.params.length === 0) {
        lines.push(`        async ${effect.name}() {`);
        lines.push(`            calls.${effect.name} += 1;`);
        lines.push(`        },`);
        return lines;
    }

    lines.push(`        async ${effect.name}(args) {`);
    lines.push(`            calls.${effect.name}.push(args);`);
    if (effect.name.startsWith('add') && !effect.returnType) {
        // e.g. addCategory
        const cat = effect.params.find((p) => p.name.toLowerCase().includes('categor'));
        if (cat) {
            lines.push(`            store.categories.add(args.${cat.name});`);
        }
    }
    if (effect.returnType) {
        for (const field of effect.returnType.fields) {
            const ts = tsTypeFromExpr(field.type);
            if (!ts.endsWith('[]') && /^[A-Z]/.test(ts)) {
                // named type — build from args + push to store.items
                lines.push(`            const ${field.name} = { ...args } as unknown as ${ts};`);
                lines.push(
                    `            store.items.push(${field.name} as unknown as Record<string, unknown>);`
                );
            }
        }
        const retFields = effect.returnType.fields
            .map((f) => {
                const ts = tsTypeFromExpr(f.type);
                if (!ts.endsWith('[]') && /^[A-Z]/.test(ts)) {
                    return `${f.name}`;
                }
                return `${f.name}: (args as Record<string, unknown>).${f.name}`;
            })
            .join(', ');
        lines.push(`            return { ${retFields} };`);
    }
    lines.push(`        },`);
    return lines;
}
