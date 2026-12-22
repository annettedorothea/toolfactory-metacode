import path from 'node:path';
import { AstUtils, type LangiumDocument } from 'langium';
import type { LangiumSharedServices } from 'langium/lsp';
import { type MetacodeFile, type UiFile } from './generated/ast.js';
import { loadModulesInDir } from './api-workspace.js';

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
