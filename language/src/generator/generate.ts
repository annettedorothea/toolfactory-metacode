import { mkdir, readFile, rm, writeFile, access } from 'node:fs/promises';
import path from 'node:path';
import type { CanonFile } from '../generated/ast.js';
import { isCanonFile } from '../generated/ast.js';
import {
    type BagVersionEntry,
    type BagVersionsFile,
    upsertOperationBagVersion
} from './bag-versions.js';
import {
    emitHandwrittenMigrateSkeleton,
    emitHandwrittenOperationSkeleton,
    emitHandwrittenReadSkeleton,
    emitModulePorts,
    emitModuleReplay,
    emitModuleTypes,
    emitOperationFunctionsInterface,
    emitOperationOrchestration,
    emitReadFunctionsInterface,
    emitReadOrchestration
} from './emit-module.js';
import {
    emitDomainError,
    emitIndex,
    emitJournal,
    emitNow,
    emitRequireBagFields,
    emitUuid
} from './emit-static.js';
import { bagFieldsForOperation, buildModuleModel } from './module-model.js';

export type GenerateResult = {
    written: string[];
    skippedHandwritten: string[];
};

const BAG_VERSIONS_FILE = 'canon-bag-versions.json';

export async function generateProject(options: {
    projectRoot: string;
    modules: CanonFile[];
}): Promise<GenerateResult> {
    const { projectRoot, modules } = options;
    const written: string[] = [];
    const skippedHandwritten: string[] = [];

    const versionsPath = path.join(projectRoot, BAG_VERSIONS_FILE);
    const versionsFile = await loadBagVersions(versionsPath);

    const generatedRoot = path.join(projectRoot, 'src', 'generated');
    await rm(generatedRoot, { recursive: true, force: true });

    await writeGenerated(path.join(generatedRoot, 'utils', 'uuid.ts'), emitUuid(), written);
    await writeGenerated(path.join(generatedRoot, 'utils', 'now.ts'), emitNow(), written);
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
    await writeGenerated(path.join(generatedRoot, 'journal', 'journal.ts'), emitJournal(), written);
    await writeGenerated(path.join(projectRoot, 'src', 'index.ts'), emitIndex(), written);

    for (const file of modules) {
        if (!isCanonFile(file)) {
            continue;
        }
        const model = buildModuleModel(file);
        const modGen = path.join(generatedRoot, model.name);
        const moduleVersions = versionsFile.modules[model.name] ?? {};

        const operationVersions: Record<string, BagVersionEntry[]> = {};
        for (const op of model.operations) {
            const fields = bagFieldsForOperation(op);
            const previous = moduleVersions[op.name] ?? [];
            operationVersions[op.name] = upsertOperationBagVersion(
                previous,
                model.version,
                fields
            );
        }
        versionsFile.modules[model.name] = {
            ...moduleVersions,
            ...operationVersions
        };

        await writeGenerated(
            path.join(modGen, `${model.name}Types.ts`),
            emitModuleTypes(model, operationVersions),
            written
        );
        await writeGenerated(
            path.join(modGen, `${model.name}Ports.ts`),
            emitModulePorts(model),
            written
        );

        for (const op of model.operations) {
            await writeGenerated(
                path.join(modGen, `${op.name}Functions.ts`),
                emitOperationFunctionsInterface(model, op),
                written
            );
            await writeGenerated(
                path.join(modGen, 'operations', `${op.name}.ts`),
                emitOperationOrchestration(model, op),
                written
            );

            const handPath = path.join(projectRoot, 'src', model.name, `${op.name}Functions.ts`);
            if (await exists(handPath)) {
                skippedHandwritten.push(handPath);
            } else {
                await writeGenerated(
                    handPath,
                    emitHandwrittenOperationSkeleton(model, op),
                    written
                );
            }
        }

        for (const read of model.reads) {
            await writeGenerated(
                path.join(modGen, `${read.name}Functions.ts`),
                emitReadFunctionsInterface(model, read),
                written
            );
            await writeGenerated(
                path.join(modGen, 'reads', `${read.name}.ts`),
                emitReadOrchestration(model, read),
                written
            );

            const handPath = path.join(projectRoot, 'src', model.name, `${read.name}Functions.ts`);
            if (await exists(handPath)) {
                skippedHandwritten.push(handPath);
            } else {
                await writeGenerated(handPath, emitHandwrittenReadSkeleton(model, read), written);
            }
        }

        if (model.operations.length > 0) {
            await writeGenerated(
                path.join(modGen, 'replay.ts'),
                emitModuleReplay(model),
                written
            );

            const migratePath = path.join(projectRoot, 'src', model.name, 'migrate.ts');
            if (await exists(migratePath)) {
                skippedHandwritten.push(migratePath);
            } else {
                await writeGenerated(
                    migratePath,
                    emitHandwrittenMigrateSkeleton(model),
                    written
                );
            }
        }
    }

    await writeFile(versionsPath, `${JSON.stringify(versionsFile, null, 2)}\n`, 'utf8');
    written.push(versionsPath);

    return { written, skippedHandwritten };
}

async function loadBagVersions(filePath: string): Promise<BagVersionsFile> {
    try {
        const raw = await readFile(filePath, 'utf8');
        const parsed = JSON.parse(raw) as BagVersionsFile;
        if (!parsed.modules) {
            return { modules: {} };
        }
        return parsed;
    } catch {
        return { modules: {} };
    }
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
