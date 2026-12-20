import path from 'node:path';
import { AstUtils, URI, type LangiumDocument } from 'langium';
import type { LangiumSharedServices } from 'langium/lsp';
import {
    type ApiFile,
    type MetacodeFile,
    isCommand,
    isMetacodeFile,
    isQuery
} from './generated/ast.js';
import { indexModules } from './api-model.js';
import { listSiblingMcodeFiles } from './project-files.js';

export type DomainExport = {
    module: string;
    name: string;
    kind: 'command' | 'query';
};

export async function loadSiblingModules(
    file: ApiFile,
    shared: LangiumSharedServices
): Promise<Map<string, MetacodeFile>> {
    const document = AstUtils.getDocument(file);
    if (document.uri.scheme !== 'file') {
        return new Map();
    }
    return loadModulesInDir(path.dirname(document.uri.fsPath), shared);
}

export async function loadModulesInDir(
    projectRoot: string,
    shared: LangiumSharedServices
): Promise<Map<string, MetacodeFile>> {
    let files: string[] = [];
    try {
        files = await listSiblingMcodeFiles(projectRoot);
    } catch {
        return new Map();
    }
    return loadModulesFromFiles(files, shared);
}

export async function loadApiProjectModules(
    document: LangiumDocument,
    shared: LangiumSharedServices
): Promise<Map<string, MetacodeFile>> {
    if (document.uri.scheme !== 'file') {
        return new Map();
    }
    return loadModulesInDir(path.dirname(document.uri.fsPath), shared);
}

export function domainExportsOf(module: MetacodeFile): DomainExport[] {
    const exports: DomainExport[] = [];
    for (const member of module.members) {
        if (isCommand(member)) {
            exports.push({ module: module.name, name: member.name, kind: 'command' });
        } else if (isQuery(member)) {
            exports.push({ module: module.name, name: member.name, kind: 'query' });
        }
    }
    return exports;
}

async function loadModulesFromFiles(
    files: string[],
    shared: LangiumSharedServices
): Promise<Map<string, MetacodeFile>> {
    const documents: LangiumDocument[] = [];
    for (const mcode of files) {
        documents.push(
            await shared.workspace.LangiumDocuments.getOrCreateDocument(URI.file(mcode))
        );
    }
    return modulesFromDocuments(documents);
}

function modulesFromDocuments(documents: LangiumDocument[]): Map<string, MetacodeFile> {
    const modules: MetacodeFile[] = [];
    for (const document of documents) {
        const ast = document.parseResult.value;
        if (isMetacodeFile(ast)) {
            modules.push(ast);
        }
    }
    return indexModules(modules);
}
