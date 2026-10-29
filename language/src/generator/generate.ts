import { mkdir, readdir, rm, writeFile, access } from 'node:fs/promises';
import path from 'node:path';
import type { CanonFile } from '../generated/ast.js';
import { isCanonFile } from '../generated/ast.js';
import {
    emitHandwrittenOperationSkeleton,
    emitHandwrittenReadSkeleton,
    emitModulePorts,
    emitModuleTypes,
    emitOperationFunctionsInterface,
    emitOperationOrchestration,
    emitReadFunctionsInterface,
    emitReadOrchestration
} from './emit-module.js';
import { emitTestHarness } from './emit-harness.js';
import {
    emitIndex,
    emitJournal,
    emitJournalTestHelpers,
    emitNow,
    emitUuid
} from './emit-static.js';
import { buildModuleModel } from './module-model.js';

export type GenerateResult = {
    written: string[];
    skippedHandwritten: string[];
};

export async function generateProject(options: {
    projectRoot: string;
    modules: CanonFile[];
}): Promise<GenerateResult> {
    const { projectRoot, modules } = options;
    const written: string[] = [];
    const skippedHandwritten: string[] = [];

    const generatedRoot = path.join(projectRoot, 'src', 'generated');
    await rm(generatedRoot, { recursive: true, force: true });

    await writeGenerated(path.join(generatedRoot, 'utils', 'uuid.ts'), emitUuid(), written);
    await writeGenerated(path.join(generatedRoot, 'utils', 'now.ts'), emitNow(), written);
    await writeGenerated(path.join(generatedRoot, 'journal', 'journal.ts'), emitJournal(), written);
    await writeGenerated(
        path.join(generatedRoot, 'journal', 'testHelpers.ts'),
        emitJournalTestHelpers(),
        written
    );
    await writeGenerated(path.join(projectRoot, 'src', 'index.ts'), emitIndex(), written);

    for (const file of modules) {
        if (!isCanonFile(file)) {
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

        await writeGenerated(
            path.join(modGen, 'test', `${model.name}TestHarness.ts`),
            emitTestHarness(model),
            written
        );
    }

    // Drop stale module folders under generated that were not part of this run? already rm'd whole generated.

    void readdir;
    return { written, skippedHandwritten };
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
