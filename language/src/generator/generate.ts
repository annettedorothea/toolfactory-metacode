import { mkdir, readFile, rm, writeFile, access } from 'node:fs/promises';
import path from 'node:path';
import type { MetacodeFile } from '../generated/ast.js';
import { isMetacodeFile } from '../generated/ast.js';
import {
    type BagVersionEntry,
    type BagVersionsFile,
    upsertOperationBagVersion
} from './bag-versions.js';
import {
    emitDevMcpCatalog,
    emitDevModuleJson,
    parseDevMcpCatalogConfig,
    parseSimulationMcpCatalogConfig,
    type DevMcpCatalogConfig
} from './emit-dev-mcp-catalog.js';
import {
    emitCommandFunctionsInterface,
    emitCommandOrchestration,
    emitHandwrittenCommandSkeleton,
    emitHandwrittenMigrateSkeleton,
    emitHandwrittenQuerySkeleton,
    emitModuleApi,
    emitModuleDispatch,
    emitModuleEffects,
    emitModuleGateways,
    emitModuleLookups,
    emitModuleReplay,
    emitModuleTypes,
    emitQueryFunctionsInterface,
    emitQueryOrchestration
} from './emit-module.js';
import {
    emitDomainError,
    emitJournal,
    emitRequireBagFields,
    emitRuntime,
    emitSpawn,
    emitTransaction
} from './emit-static.js';
import { bagFieldsForCommand, buildModuleModel } from './module-model.js';

export type GenerateResult = {
    written: string[];
    skippedHandwritten: string[];
};

const BAG_VERSIONS_FILE = 'metacode-bag-versions.json';

export async function generateProject(options: {
    projectRoot: string;
    modules: MetacodeFile[];
}): Promise<GenerateResult> {
    const { projectRoot, modules } = options;
    const written: string[] = [];
    const skippedHandwritten: string[] = [];

    const versionsPath = path.join(projectRoot, BAG_VERSIONS_FILE);
    const appVersion = await readAppVersion(projectRoot);
    const versionsFile = await loadBagVersions(versionsPath);

    const generatedRoot = path.join(projectRoot, 'src', 'generated');
    await rm(generatedRoot, { recursive: true, force: true });

    await writeGenerated(path.join(generatedRoot, 'utils', 'runtime.ts'), emitRuntime(), written);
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
        const moduleVersions = versionsFile.modules[model.name] ?? {};

        const commandVersions: Record<string, BagVersionEntry[]> = {};
        for (const command of model.commands) {
            const fields = bagFieldsForCommand(command);
            const previous = moduleVersions[command.name] ?? [];
            commandVersions[command.name] = upsertOperationBagVersion(
                previous,
                model.version,
                fields
            );
        }
        versionsFile.modules[model.name] = {
            ...moduleVersions,
            ...commandVersions
        };

        await writeGenerated(
            path.join(modGen, `${model.name}Types.ts`),
            emitModuleTypes(model, commandVersions),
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

        if (model.commands.length > 0) {
            await writeGenerated(path.join(modGen, 'replay.ts'), emitModuleReplay(model), written);

            const migratePath = path.join(projectRoot, 'src', model.name, 'migrate.ts');
            if (await exists(migratePath)) {
                skippedHandwritten.push(migratePath);
            } else {
                await writeGenerated(migratePath, emitHandwrittenMigrateSkeleton(model), written);
            }
        }
    }

    await writeFile(versionsPath, `${JSON.stringify(versionsFile, null, 2)}\n`, 'utf8');
    written.push(versionsPath);

    await maybeEmitMcpCatalogs({ projectRoot, modules, written });

    return { written, skippedHandwritten };
}

async function maybeEmitMcpCatalogs(options: {
    projectRoot: string;
    modules: MetacodeFile[];
    written: string[];
}): Promise<void> {
    const { projectRoot, modules, written } = options;
    const configPath = path.join(projectRoot, 'metacode.config.json');
    let configRaw: unknown;
    try {
        configRaw = JSON.parse(await readFile(configPath, 'utf8'));
    } catch (error) {
        if (isErrnoException(error) && error.code === 'ENOENT') {
            return;
        }
        throw error;
    }

    const configs: DevMcpCatalogConfig[] = [];
    const dev = parseDevMcpCatalogConfig(configRaw);
    if (dev) {
        configs.push(dev);
    }
    const simulation = parseSimulationMcpCatalogConfig(configRaw);
    if (simulation) {
        configs.push(simulation);
    }

    for (const config of configs) {
        await writeMcpCatalog({ projectRoot, modules, written, config });
    }
}

async function writeMcpCatalog(options: {
    projectRoot: string;
    modules: MetacodeFile[];
    written: string[];
    config: DevMcpCatalogConfig;
}): Promise<void> {
    const { projectRoot, modules, written, config } = options;
    const configKey = config.mode === 'dev' ? 'devMcpCatalog' : 'simulationMcpCatalog';
    const models = [];
    for (const moduleName of config.modules) {
        const modelFile = modules.find((file) => isMetacodeFile(file) && file.name === moduleName);
        if (!modelFile || !isMetacodeFile(modelFile)) {
            throw new Error(
                `metacode.config.json: ${configKey}.modules entry "${moduleName}" not found in project`
            );
        }
        models.push(buildModuleModel(modelFile));
    }

    const catalog = emitDevMcpCatalog(models, config);
    const catalogOut = path.resolve(projectRoot, config.out);
    await mkdir(path.dirname(catalogOut), { recursive: true });
    await writeFile(catalogOut, `${JSON.stringify(catalog, null, 4)}\n`, 'utf8');
    written.push(catalogOut);

    const moduleOut = path.join(path.dirname(catalogOut), 'module.json');
    const suffix = config.mode === 'dev' ? 'dev' : 'sim';
    const serverLabel = config.modules.join('-');
    await writeFile(
        moduleOut,
        emitDevModuleJson({
            serverName: `toolfactory-mcp-${serverLabel}-${suffix}`,
            catalogFileName: path.basename(catalogOut)
        }),
        'utf8'
    );
    written.push(moduleOut);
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

async function loadBagVersions(filePath: string): Promise<BagVersionsFile> {
    try {
        const raw = await readFile(filePath, 'utf8');
        const parsed: unknown = JSON.parse(raw);
        if (!isBagVersionsFile(parsed)) {
            throw new Error(`Invalid ${path.basename(filePath)}: expected { "modules": { ... } }`);
        }
        return parsed;
    } catch (error) {
        if (isErrnoException(error) && error.code === 'ENOENT') {
            return { modules: {} };
        }
        throw error;
    }
}

function isBagVersionsFile(value: unknown): value is BagVersionsFile {
    if (value === null || typeof value !== 'object' || Array.isArray(value)) {
        return false;
    }
    const modules = (value as { modules?: unknown }).modules;
    if (modules === null || typeof modules !== 'object' || Array.isArray(modules)) {
        return false;
    }
    for (const moduleEntry of Object.values(modules as Record<string, unknown>)) {
        if (moduleEntry === null || typeof moduleEntry !== 'object' || Array.isArray(moduleEntry)) {
            return false;
        }
        for (const versions of Object.values(moduleEntry as Record<string, unknown>)) {
            if (!Array.isArray(versions)) {
                return false;
            }
        }
    }
    return true;
}

function isErrnoException(error: unknown): error is NodeJS.ErrnoException {
    return error instanceof Error && 'code' in error;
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
