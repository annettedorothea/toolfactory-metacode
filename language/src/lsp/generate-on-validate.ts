import path from 'node:path';
import { DocumentState, URI, type LangiumDocument } from 'langium';
import type { LangiumSharedServices } from 'langium/lsp';
import { isMetacodeFile, type MetacodeFile } from '../generated/ast.js';
import { generateProject } from '../generator/generate.js';
import { listSiblingMcodeFiles } from '../project-files.js';

export { listSiblingMcodeFiles } from '../project-files.js';

export type GenerateProjectOutcome =
    | { status: 'generated'; projectRoot: string; written: number }
    | {
          status: 'skipped';
          projectRoot: string;
          reason: 'no-files' | 'validation-errors' | 'busy' | 'invalid-ast';
          errorCount?: number;
      }
    | { status: 'failed'; projectRoot: string; message: string };

const generatingProjects = new Set<string>();

export function registerGenerateOnValidate(shared: LangiumSharedServices): void {
    const timers = new Map<string, ReturnType<typeof setTimeout>>();

    shared.workspace.DocumentBuilder.onBuildPhase(DocumentState.Validated, (documents) => {
        for (const document of documents) {
            if (document.uri.scheme !== 'file' || !document.uri.path.endsWith('.mcode')) {
                continue;
            }
            const projectRoot = path.dirname(document.uri.fsPath);
            if (generatingProjects.has(projectRoot)) {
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
                    void generateProjectIfValid(projectRoot, shared).catch((error) => {
                        console.error('[metacode] generate failed:', error);
                    });
                }, 400)
            );
        }
    });
}

export async function generateProjectIfValid(
    projectRoot: string,
    shared: LangiumSharedServices
): Promise<GenerateProjectOutcome> {
    if (generatingProjects.has(projectRoot)) {
        return { status: 'skipped', projectRoot, reason: 'busy' };
    }
    generatingProjects.add(projectRoot);
    try {
        const files = await listSiblingMcodeFiles(projectRoot);
        if (files.length === 0) {
            return { status: 'skipped', projectRoot, reason: 'no-files' };
        }

        const documents: LangiumDocument[] = [];
        for (const file of files) {
            documents.push(
                await shared.workspace.LangiumDocuments.getOrCreateDocument(URI.file(file))
            );
        }
        await shared.workspace.DocumentBuilder.build(documents, { validation: true });

        const modules: MetacodeFile[] = [];
        let errorCount = 0;
        for (const document of documents) {
            const errors = (document.diagnostics ?? []).filter((d) => d.severity === 1);
            errorCount += errors.length;
            if (errors.length > 0) {
                continue;
            }
            const ast = document.parseResult.value;
            if (!isMetacodeFile(ast)) {
                return { status: 'skipped', projectRoot, reason: 'invalid-ast' };
            }
            modules.push(ast);
        }
        if (errorCount > 0) {
            return { status: 'skipped', projectRoot, reason: 'validation-errors', errorCount };
        }

        const result = await generateProject({ projectRoot, modules });
        return { status: 'generated', projectRoot, written: result.written.length };
    } catch (error) {
        const message = error instanceof Error ? error.message : String(error);
        return { status: 'failed', projectRoot, message };
    } finally {
        generatingProjects.delete(projectRoot);
    }
}
