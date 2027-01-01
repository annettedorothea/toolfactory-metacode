import { mkdir, readFile, rm, writeFile, access } from 'node:fs/promises';
import path from 'node:path';
import type { ApiFile, MetacodeFile, UiFile } from '../generated/ast.js';
import { isMetacodeFile } from '../generated/ast.js';
import { resolveApiModel } from '../api-model.js';
import { resolveUiProject } from '../ui-model.js';
import { emitterFor, emitWidgetAttrsHelper, UI_FILE_WIDGETS } from './emit-ui.js';
import { isUiForm, isUiLeafControl } from '../generated/ast.js';
import { emitProductHttp } from './emit-http.js';
import { emitProductClient } from './emit-http-client.js';
import { isBrowserProject } from './browser-project.js';
import { emitOpenApiYaml } from './emit-openapi.js';
import { emitUiCatalogJson } from './emit-ui-catalog.js';
import {
    emitDevMcpCatalog,
    emitDevModuleJson,
    type DevMcpCatalogConfig
} from './emit-dev-mcp-catalog.js';
import { loadProjectConfig } from './project-config.js';
import {
    emitCommandFunctionsInterface,
    emitCommandOrchestration,
    emitHandwrittenCommandSkeleton,
    emitHandwrittenQuerySkeleton,
    emitModuleApi,
    emitModuleDispatch,
    emitModuleEffects,
    emitModuleGateways,
    emitModuleLookups,
    emitModuleTypes,
    emitQueryFunctionsInterface,
    emitQueryOrchestration
} from './emit-module.js';
import { emitOperationSchemas } from './emit-operation-schemas.js';
import {
    emitBagForJournal,
    emitDomainError,
    emitJournal,
    emitRequireBagFields,
    emitRuntime,
    emitSpawn,
    emitTransaction
} from './emit-static.js';
import { buildModuleModel } from './module-model.js';

export type GenerateResult = {
    written: string[];
    skippedHandwritten: string[];
};

export async function generateProject(options: {
    projectRoot: string;
    modules: MetacodeFile[];
    api?: { file: ApiFile; fsPath: string };
    uis?: Array<{ file: UiFile; fsPath: string }>;
}): Promise<GenerateResult> {
    const { projectRoot, modules, api, uis } = options;
    const written: string[] = [];
    const skippedHandwritten: string[] = [];

    const appVersion = await readAppVersion(projectRoot);

    const generatedRoot = path.join(projectRoot, 'src', 'generated');
    await rm(generatedRoot, { recursive: true, force: true });

    await writeGenerated(path.join(generatedRoot, 'utils', 'runtime.ts'), emitRuntime(), written);
    await writeGenerated(
        path.join(generatedRoot, 'utils', 'bagForJournal.ts'),
        emitBagForJournal(),
        written
    );
    await writeGenerated(
        path.join(generatedRoot, 'utils', 'requireBagFields.ts'),
        emitRequireBagFields(),
        written
    );
    await writeGenerated(
        path.join(generatedRoot, 'utils', 'domainError.ts'),
        emitDomainError(),
        written
    );
    await writeGenerated(path.join(generatedRoot, 'utils', 'spawn.ts'), emitSpawn(), written);
    await writeGenerated(
        path.join(generatedRoot, 'utils', 'transaction.ts'),
        emitTransaction(),
        written
    );
    await writeGenerated(
        path.join(generatedRoot, 'journal', 'journal.ts'),
        emitJournal(appVersion),
        written
    );

    for (const file of modules) {
        if (!isMetacodeFile(file)) {
            continue;
        }
        const model = buildModuleModel(file);
        const modGen = path.join(generatedRoot, model.name);

        await writeGenerated(
            path.join(modGen, `${model.name}Types.ts`),
            emitModuleTypes(model),
            written
        );
        await writeGenerated(
            path.join(modGen, 'operationSchemas.ts'),
            emitOperationSchemas(model),
            written
        );
        await writeGenerated(
            path.join(modGen, `${model.name}Lookups.ts`),
            emitModuleLookups(model),
            written
        );
        await writeGenerated(
            path.join(modGen, `${model.name}Effects.ts`),
            emitModuleEffects(model),
            written
        );
        await writeGenerated(
            path.join(modGen, `${model.name}Gateways.ts`),
            emitModuleGateways(model),
            written
        );

        for (const command of model.commands) {
            await writeGenerated(
                path.join(modGen, `${command.name}Functions.ts`),
                emitCommandFunctionsInterface(model, command),
                written
            );
            await writeGenerated(
                path.join(modGen, 'commands', `${command.name}.ts`),
                emitCommandOrchestration(model, command),
                written
            );

            const handPath = path.join(
                projectRoot,
                'src',
                model.name,
                `${command.name}Functions.ts`
            );
            if (await exists(handPath)) {
                skippedHandwritten.push(handPath);
            } else {
                await writeGenerated(
                    handPath,
                    emitHandwrittenCommandSkeleton(model, command),
                    written
                );
            }
        }

        for (const query of model.queries) {
            await writeGenerated(
                path.join(modGen, `${query.name}Functions.ts`),
                emitQueryFunctionsInterface(model, query),
                written
            );
            await writeGenerated(
                path.join(modGen, 'queries', `${query.name}.ts`),
                emitQueryOrchestration(model, query),
                written
            );

            const handPath = path.join(projectRoot, 'src', model.name, `${query.name}Functions.ts`);
            if (await exists(handPath)) {
                skippedHandwritten.push(handPath);
            } else {
                await writeGenerated(handPath, emitHandwrittenQuerySkeleton(model, query), written);
            }
        }

        if (model.commands.length > 0 || model.queries.length > 0) {
            await writeGenerated(
                path.join(modGen, 'dispatch.ts'),
                emitModuleDispatch(model),
                written
            );
            await writeGenerated(
                path.join(modGen, `${model.name}Api.ts`),
                emitModuleApi(model),
                written
            );
        }
    }

    await maybeEmitMcpCatalogs({ projectRoot, modules, written });

    if (api) {
        await emitApiArtifacts({ projectRoot, modules, api, written });
    }

    if (uis && uis.length > 0) {
        await emitUiArtifacts({ projectRoot, modules, uis, written, skippedHandwritten });
    }

    return { written, skippedHandwritten };
}

async function emitApiArtifacts(options: {
    projectRoot: string;
    modules: MetacodeFile[];
    api: { file: ApiFile; fsPath: string };
    written: string[];
}): Promise<void> {
    const { projectRoot, modules, api, written } = options;
    const model = resolveApiModel(api.file, modules);
    await writeGenerated(
        path.join(projectRoot, 'src', 'generated', 'http', 'productHttp.ts'),
        emitProductHttp(model),
        written
    );
    const config = await loadProjectConfig(projectRoot);
    if (config.client) {
        const clientOut = path.resolve(projectRoot, config.client);
        await requireExistingParent(clientOut, `client path '${config.client}'`);
        if (!(await isBrowserProject(path.dirname(clientOut)))) {
            throw new Error(
                `client path '${config.client}' is not inside a browser project (tsconfig lib must include DOM).`
            );
        }
        await writeExisting(clientOut, emitProductClient(model, modules), written);
    }
    if (config.openapi) {
        const openapiOut = path.resolve(projectRoot, config.openapi);
        await requireExistingParent(openapiOut, `openapi path '${config.openapi}'`);
        await writeExisting(openapiOut, emitOpenApiYaml(model, modules), written);
    }
}

const DEFAULT_UI_BIND = 'src/ui/generated/bindUi.ts';
const DEFAULT_UI_PREVIEW = 'src/ui/generated/preview.ts';
const DEFAULT_UI_VIEW = 'src/ui/generated/view.ts';
const DEFAULT_UI_QUERIES = 'src/ui/generated/queries.ts';

async function emitUiArtifacts(options: {
    projectRoot: string;
    modules: MetacodeFile[];
    uis: Array<{ file: UiFile; fsPath: string }>;
    written: string[];
    skippedHandwritten: string[];
}): Promise<void> {
    const { projectRoot, modules, uis, written, skippedHandwritten } = options;
    const config = await loadProjectConfig(projectRoot);
    const configured = Boolean(config.uiBind || config.uiPreview);
    const bindRel = configured ? config.uiBind : DEFAULT_UI_BIND;
    const previewRel = configured ? config.uiPreview : DEFAULT_UI_PREVIEW;
    const catalogs = [...uis]
        .sort((left, right) => left.fsPath.localeCompare(right.fsPath))
        .map((ui) => ({
            id: path.basename(ui.fsPath, '.ui'),
            file: ui.file
        }));
    const model = resolveUiProject(catalogs, modules);
    const emitter = emitterFor(model.flavour);

    const widgetsDir = path.join(projectRoot, 'src', 'ui', 'widgets');
    await mkdir(widgetsDir, { recursive: true });
    const attrsPath = path.join(widgetsDir, 'attrs.ts');
    if (await exists(attrsPath)) {
        skippedHandwritten.push(attrsPath);
    } else {
        await writeGenerated(attrsPath, emitWidgetAttrsHelper(), written);
    }
    for (const kind of UI_FILE_WIDGETS) {
        const widgetPath = path.join(widgetsDir, `${kind}.ts`);
        if (await exists(widgetPath)) {
            skippedHandwritten.push(widgetPath);
        } else {
            await writeGenerated(widgetPath, emitter.emitWidgetDefault(kind), written);
        }
    }
    await rm(path.join(widgetsDir, 'index.ts'), { force: true });
    await rm(path.join(widgetsDir, 'custom.ts'), { force: true });

    const formsDir = path.join(projectRoot, 'src', 'ui', 'forms');
    const controlDir = path.join(projectRoot, 'src', 'ui', 'controls');
    await mkdir(formsDir, { recursive: true });
    await mkdir(controlDir, { recursive: true });
    await rm(path.join(projectRoot, 'src', 'ui', 'generated', 'controls.ts'), { force: true });
    await rm(path.join(projectRoot, 'src', 'ui', 'generated', 'forms'), {
        recursive: true,
        force: true
    });
    for (const control of model.controls) {
        if (isUiLeafControl(control)) {
            const rel = path.join('src', 'ui', 'controls', `${control.name}.ts`);
            const filePath = path.join(projectRoot, rel);
            if (await exists(filePath)) {
                skippedHandwritten.push(filePath);
            } else {
                await writeGenerated(
                    filePath,
                    emitter.emitControlDefault(control.kind, control.name, control.params, rel),
                    written
                );
            }
            continue;
        }
        if (!isUiForm(control)) {
            continue;
        }
        for (const field of control.fields) {
            const uiId = `${control.name}.${field.name}`;
            const rel = path.join('src', 'ui', 'controls', `${uiId}.ts`);
            const filePath = path.join(projectRoot, rel);
            if (await exists(filePath)) {
                skippedHandwritten.push(filePath);
            } else {
                await writeGenerated(
                    filePath,
                    emitter.emitControlDefault(field.kind, uiId, [], rel),
                    written
                );
            }
        }
        const layoutRel = path.join('src', 'ui', 'forms', `${control.name}.ts`);
        const layoutPath = path.join(projectRoot, layoutRel);
        if (await exists(layoutPath)) {
            skippedHandwritten.push(layoutPath);
        } else {
            await writeGenerated(layoutPath, emitter.emitFormLayout(control, layoutRel), written);
        }
    }

    if (bindRel) {
        await writeUiArtifact({
            projectRoot,
            rel: bindRel,
            label: `uiBind path '${bindRel}'`,
            content: emitter.emitBind(model, modules, bindRel),
            written
        });
    }
    await writeUiArtifact({
        projectRoot,
        rel: DEFAULT_UI_VIEW,
        label: `uiView path '${DEFAULT_UI_VIEW}'`,
        content: emitter.emitView(model, modules, DEFAULT_UI_VIEW),
        written
    });
    await writeUiArtifact({
        projectRoot,
        rel: DEFAULT_UI_QUERIES,
        label: `uiQueries path '${DEFAULT_UI_QUERIES}'`,
        content: emitter.emitQueries(model, DEFAULT_UI_QUERIES, {
            bindPath: bindRel
        }),
        written
    });
    if (previewRel) {
        await writeUiArtifact({
            projectRoot,
            rel: previewRel,
            label: `uiPreview path '${previewRel}'`,
            content: emitter.emitPreview(model, previewRel, {
                bindPath: bindRel
            }),
            written
        });
    }
    if (config.uiCatalog) {
        const catalogOut = path.resolve(projectRoot, config.uiCatalog);
        await requireExistingParent(catalogOut, `uiCatalog path '${config.uiCatalog}'`);
        await writeExisting(catalogOut, emitUiCatalogJson(model, modules), written);
    }
}

async function writeUiArtifact(options: {
    projectRoot: string;
    rel: string;
    label: string;
    content: string;
    written: string[];
}): Promise<void> {
    const out = path.resolve(options.projectRoot, options.rel);
    await requireExistingParent(out, options.label);
    if (!(await isBrowserProject(path.dirname(out)))) {
        throw new Error(
            `${options.label} is not inside a browser project (tsconfig lib must include DOM).`
        );
    }
    await writeExisting(out, options.content, options.written);
}

async function maybeEmitMcpCatalogs(options: {
    projectRoot: string;
    modules: MetacodeFile[];
    written: string[];
}): Promise<void> {
    const { projectRoot, modules, written } = options;
    const config = await loadProjectConfig(projectRoot);
    if (config.devMcpCatalog) {
        await writeMcpCatalog({
            projectRoot,
            modules,
            written,
            config: config.devMcpCatalog
        });
    }
}

async function writeMcpCatalog(options: {
    projectRoot: string;
    modules: MetacodeFile[];
    written: string[];
    config: DevMcpCatalogConfig;
}): Promise<void> {
    const { projectRoot, modules, written, config } = options;
    const models = [];
    for (const moduleName of config.modules) {
        const modelFile = modules.find((file) => isMetacodeFile(file) && file.name === moduleName);
        if (!modelFile || !isMetacodeFile(modelFile)) {
            throw new Error(
                `metacode.config.json: devMcpCatalog.modules entry "${moduleName}" not found in project`
            );
        }
        models.push(buildModuleModel(modelFile));
    }

    const catalog = emitDevMcpCatalog(models, config);
    const catalogOut = path.resolve(projectRoot, config.out);
    await requireExistingParent(catalogOut, `devMcpCatalog.out '${config.out}'`);
    await writeExisting(catalogOut, `${JSON.stringify(catalog, null, 4)}\n`, written);

    const moduleOut = path.join(path.dirname(catalogOut), 'module.json');
    const serverLabel = config.modules.join('-');
    await writeExisting(
        moduleOut,
        emitDevModuleJson({
            serverName: `toolfactory-mcp-${serverLabel}-dev`,
            catalogFileName: path.basename(catalogOut)
        }),
        written
    );
}

async function requireExistingParent(filePath: string, label: string): Promise<void> {
    const parent = path.dirname(filePath);
    if (!(await exists(parent))) {
        throw new Error(`${label}: parent directory does not exist: ${parent}`);
    }
}

async function writeExisting(filePath: string, content: string, written: string[]): Promise<void> {
    await writeFile(filePath, content, 'utf8');
    written.push(filePath);
}

async function readAppVersion(projectRoot: string): Promise<string> {
    const packagePath = path.join(projectRoot, 'package.json');
    try {
        const raw = await readFile(packagePath, 'utf8');
        const parsed = JSON.parse(raw) as { version?: unknown };
        if (typeof parsed.version === 'string' && parsed.version.length > 0) {
            return parsed.version;
        }
    } catch {
        // fall through
    }
    throw new Error(`Could not read version from ${packagePath}`);
}

async function writeGenerated(filePath: string, content: string, written: string[]): Promise<void> {
    await mkdir(path.dirname(filePath), { recursive: true });
    await writeFile(filePath, content, 'utf8');
    written.push(filePath);
}

async function exists(filePath: string): Promise<boolean> {
    try {
        await access(filePath);
        return true;
    } catch {
        return false;
    }
}
