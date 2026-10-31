import { readdir } from 'node:fs/promises';
import path from 'node:path';
import { DocumentState, URI, type LangiumDocument } from 'langium';
import type { LangiumSharedServices } from 'langium/lsp';
import { isMetacodeFile, type MetacodeFile } from '../generated/ast.js';
import { generateProject } from '../generator/generate.js';

/**
 * After a .mcode document validates cleanly, regenerate the whole project root.
 * Loads every sibling `*.mcode` in that directory (same root as CLI `--out`), so
 * multi-module projects are not wiped when only one file is saved.
 * Debounced per project root so typing does not thrash the filesystem.
 */
export function registerGenerateOnValidate(shared: LangiumSharedServices): void {
    const timers = new Map<string, ReturnType<typeof setTimeout>>();
    const generating = new Set<string>();

    shared.workspace.DocumentBuilder.onBuildPhase(DocumentState.Validated, (documents) => {
        for (const document of documents) {
            if (!document.uri.path.endsWith('.mcode')) {
                continue;
            }
            const projectRoot = path.dirname(document.uri.fsPath);
            if (generating.has(projectRoot)) {
                continue;
            }
            const previous = timers.get(projectRoot);
            if (previous) {
                clearTimeout(previous);
            }
            timers.set(
                projectRoot,
                setTimeout(() => {
                    timers.delete(projectRoot);
                    void runGenerate(projectRoot, shared, generating).catch((error) => {
                        console.error('[metacode] generate failed:', error);
                    });
                }, 400)
            );
        }
    });
}

export async function listSiblingMcodeFiles(projectRoot: string): Promise<string[]> {
    const entries = await readdir(projectRoot, { withFileTypes: true });
    return entries
        .filter((entry) => entry.isFile() && entry.name.endsWith('.mcode'))
        .map((entry) => path.join(projectRoot, entry.name))
        .sort();
}

async function runGenerate(
    projectRoot: string,
    shared: LangiumSharedServices,
    generating: Set<string>
): Promise<void> {
    if (generating.has(projectRoot)) {
        return;
    }
    generating.add(projectRoot);
    try {
        const files = await listSiblingMcodeFiles(projectRoot);
        if (files.length === 0) {
            return;
        }

        const documents: LangiumDocument[] = [];
        for (const file of files) {
            documents.push(
                await shared.workspace.LangiumDocuments.getOrCreateDocument(URI.file(file))
            );
        }
        await shared.workspace.DocumentBuilder.build(documents, { validation: true });

        const modules: MetacodeFile[] = [];
        for (const document of documents) {
            const errors = (document.diagnostics ?? []).filter((d) => d.severity === 1);
            if (errors.length > 0) {
                return;
            }
            const ast = document.parseResult.value;
            if (!isMetacodeFile(ast)) {
                return;
            }
            modules.push(ast);
        }

        await generateProject({ projectRoot, modules });
    } finally {
        generating.delete(projectRoot);
    }
}
