import { readdir } from 'node:fs/promises';
import path from 'node:path';
import { URI, type LangiumDocument } from 'langium';
import { NodeFileSystem } from 'langium/node';
import { createMetacodeServices } from '../metacode-module.js';
import type { MetacodeFile } from '../generated/ast.js';
import { isMetacodeFile } from '../generated/ast.js';

export type LoadedWorkspace = {
    documents: LangiumDocument[];
    modules: MetacodeFile[];
    diagnostics: Array<{ uri: string; message: string; severity?: number }>;
};

export async function loadMetacodePaths(inputPaths: string[]): Promise<LoadedWorkspace> {
    const files = await resolveMetacodeFiles(inputPaths);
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

    return { documents, modules, diagnostics };
}

async function resolveMetacodeFiles(inputPaths: string[]): Promise<string[]> {
    const results: string[] = [];
    for (const input of inputPaths) {
        const resolved = path.resolve(input);
        const statPaths = await expandPath(resolved);
        results.push(...statPaths);
    }
    return [...new Set(results)];
}

async function expandPath(resolved: string): Promise<string[]> {
    try {
        const entries = await readdir(resolved, { withFileTypes: true });
        const files: string[] = [];
        for (const entry of entries) {
            const full = path.join(resolved, entry.name);
            if (entry.isDirectory()) {
                files.push(...(await expandPath(full)));
            } else if (entry.isFile() && entry.name.endsWith('.mcode')) {
                files.push(full);
            }
        }
        return files;
    } catch {
        if (resolved.endsWith('.mcode')) {
            return [resolved];
        }
        throw new Error(`Not a .mcode file or directory: ${resolved}`);
    }
}

export function hasErrors(diagnostics: LoadedWorkspace['diagnostics']): boolean {
    return diagnostics.some((d) => d.severity === 1);
}
