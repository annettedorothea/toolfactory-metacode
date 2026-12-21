import { mkdir, readFile, rm, writeFile, access } from 'node:fs/promises';
import path from 'node:path';
import type { ApiFile, MetacodeFile } from '../generated/ast.js';
import { isMetacodeFile } from '../generated/ast.js';
import { resolveApiModel } from '../api-model.js';
import { emitProductHttp } from './emit-http.js';
import { emitProductClient } from './emit-http-client.js';
import { isBrowserProject } from './browser-project.js';
import { emitOpenApiYaml } from './emit-openapi.js';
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
}): Promise<GenerateResult> {
    const { projectRoot, modules, api } = options;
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
