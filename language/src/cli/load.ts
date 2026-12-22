import path from 'node:path';
import { URI, type LangiumDocument } from 'langium';
import { NodeFileSystem } from 'langium/node';
import { createMetacodeServices } from '../metacode-module.js';
import type { ApiFile, MetacodeFile, UiFile } from '../generated/ast.js';
import { isApiFile, isMetacodeFile, isUiFile } from '../generated/ast.js';
import {
    listSiblingApiFiles,
    listSiblingMcodeFiles,
    listSiblingUiFiles,
    resolveMetacodeProjectDirs
} from '../project-files.js';

export type LoadedWorkspace = {
    documents: LangiumDocument[];
    modules: MetacodeFile[];
    api?: { file: ApiFile; fsPath: string };
    ui?: { file: UiFile; fsPath: string };
    diagnostics: Array<{ uri: string; message: string; severity?: number }>;
    projectRoots: string[];
};

export async function loadMetacodePaths(inputPaths: string[]): Promise<LoadedWorkspace> {
    const projectRoots = await resolveMetacodeProjectDirs(inputPaths);
    const mcodeFiles: string[] = [];
    const apiFiles: string[] = [];
    const uiFiles: string[] = [];
    for (const root of projectRoots) {
        mcodeFiles.push(...(await listSiblingMcodeFiles(root)));
        apiFiles.push(...(await listSiblingApiFiles(root)));
        uiFiles.push(...(await listSiblingUiFiles(root)));
    }
    if (mcodeFiles.length === 0) {
        throw new Error('No .mcode files found.');
    }
    if (apiFiles.length > 1 && projectRoots.length === 1) {
        throw new Error('Expected at most one .api file in the project directory.');
    }
    if (uiFiles.length > 1 && projectRoots.length === 1) {
        throw new Error('Expected at most one .ui file in the project directory.');
    }

    const { shared } = createMetacodeServices(NodeFileSystem);
    const documents: LangiumDocument[] = [];
    for (const file of [...mcodeFiles, ...apiFiles, ...uiFiles]) {
        const uri = URI.file(path.resolve(file));
        documents.push(await shared.workspace.LangiumDocuments.getOrCreateDocument(uri));
    }
    await shared.workspace.DocumentBuilder.build(documents, { validation: true });

    const diagnostics: LoadedWorkspace['diagnostics'] = [];
    const modules: MetacodeFile[] = [];
    let api: LoadedWorkspace['api'];
    let ui: LoadedWorkspace['ui'];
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
        if (isApiFile(value)) {
            if (api) {
                throw new Error('Expected at most one .api file in the project directory.');
            }
            api = { file: value, fsPath: document.uri.fsPath };
        }
        if (isUiFile(value)) {
            if (ui) {
                throw new Error('Expected at most one .ui file in the project directory.');
            }
            ui = { file: value, fsPath: document.uri.fsPath };
        }
    }

    return { documents, modules, api, ui, diagnostics, projectRoots };
}

export function hasErrors(diagnostics: LoadedWorkspace['diagnostics']): boolean {
    return diagnostics.some((d) => d.severity === 1);
}
