import path from 'node:path';
import { DocumentState, URI, type LangiumDocument } from 'langium';
import type { LangiumSharedServices } from 'langium/lsp';
import { isMetacodeFile, type MetacodeFile } from '../generated/ast.js';
import { generateProject } from '../generator/generate.js';
import { listSiblingMcodeFiles } from '../project-files.js';

export { listSiblingMcodeFiles } from '../project-files.js';

export function registerGenerateOnValidate(shared: LangiumSharedServices): void {
    const timers = new Map<string, ReturnType<typeof setTimeout>>();
    const generating = new Set<string>();

    shared.workspace.DocumentBuilder.onBuildPhase(DocumentState.Validated, (documents) => {
        for (const document of documents) {
            if (document.uri.scheme !== 'file' || !document.uri.path.endsWith('.mcode')) {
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
