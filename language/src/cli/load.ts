import path from 'node:path';
import { URI, type LangiumDocument } from 'langium';
import { NodeFileSystem } from 'langium/node';
import { createMetacodeServices } from '../metacode-module.js';
import type { MetacodeFile } from '../generated/ast.js';
import { isMetacodeFile } from '../generated/ast.js';
import { listSiblingMcodeFiles, resolveMetacodeProjectDirs } from '../project-files.js';

export type LoadedWorkspace = {
    documents: LangiumDocument[];
    modules: MetacodeFile[];
    diagnostics: Array<{ uri: string; message: string; severity?: number }>;
    projectRoots: string[];
};

export async function loadMetacodePaths(inputPaths: string[]): Promise<LoadedWorkspace> {
    const projectRoots = await resolveMetacodeProjectDirs(inputPaths);
    const files: string[] = [];
    for (const root of projectRoots) {
        files.push(...(await listSiblingMcodeFiles(root)));
    }
    if (files.length === 0) {
        throw new Error('No .mcode files found.');
    }

    const { shared } = createMetacodeServices(NodeFileSystem);
    const documents: LangiumDocument[] = [];
    for (const file of files) {
        const uri = URI.file(path.resolve(file));
        documents.push(await shared.workspace.LangiumDocuments.getOrCreateDocument(uri));
    }
    await shared.workspace.DocumentBuilder.build(documents, { validation: true });

    const diagnostics: LoadedWorkspace['diagnostics'] = [];
    const modules: MetacodeFile[] = [];
    for (const document of documents) {
        for (const d of document.diagnostics ?? []) {
            diagnostics.push({
                uri: document.uri.toString(),
                message: typeof d.message === 'string' ? d.message : String(d.message),
                severity: d.severity
            });
        }
        const value = document.parseResult.value;
        if (isMetacodeFile(value)) {
            modules.push(value);
        }
    }

    return { documents, modules, diagnostics, projectRoots };
}

export function hasErrors(diagnostics: LoadedWorkspace['diagnostics']): boolean {
    return diagnostics.some((d) => d.severity === 1);
}
