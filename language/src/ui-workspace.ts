import path from 'node:path';
import { AstUtils, URI, type LangiumDocument } from 'langium';
import type { LangiumSharedServices } from 'langium/lsp';
import { type MetacodeFile, type UiFile, isUiFile } from './generated/ast.js';
import { loadModulesInDir } from './api-workspace.js';
import { listSiblingUiFiles } from './project-files.js';

export async function loadUiSiblingModules(
    file: UiFile,
    shared: LangiumSharedServices
): Promise<Map<string, MetacodeFile>> {
    const document = AstUtils.getDocument(file);
    if (document.uri.scheme !== 'file') {
        return new Map();
    }
    return loadModulesInDir(path.dirname(document.uri.fsPath), shared);
}

export async function loadUiProjectModules(
    document: LangiumDocument,
    shared: LangiumSharedServices
): Promise<Map<string, MetacodeFile>> {
    if (document.uri.scheme !== 'file') {
        return new Map();
    }
    return loadModulesInDir(path.dirname(document.uri.fsPath), shared);
}

export async function loadUiSiblingFiles(
    file: UiFile,
    shared: LangiumSharedServices
): Promise<Array<{ id: string; file: UiFile; fsPath: string }>> {
    const document = AstUtils.getDocument(file);
    if (document.uri.scheme !== 'file') {
        return [];
    }
    const projectRoot = path.dirname(document.uri.fsPath);
    let files: string[] = [];
    try {
        files = await listSiblingUiFiles(projectRoot);
    } catch {
        return [];
    }
    const loaded: Array<{ id: string; file: UiFile; fsPath: string }> = [];
    for (const fsPath of files) {
        const sibling = await shared.workspace.LangiumDocuments.getOrCreateDocument(
            URI.file(fsPath)
        );
        const ast = sibling.parseResult.value;
        if (isUiFile(ast)) {
            loaded.push({
                id: path.basename(fsPath, '.ui'),
                file: ast,
                fsPath
            });
        }
    }
    return loaded;
}
