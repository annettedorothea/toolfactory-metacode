import path from 'node:path';
import { DocumentState, URI, type LangiumDocument } from 'langium';
import type { LangiumSharedServices } from 'langium/lsp';
import {
    isApiFile,
    isMetacodeFile,
    isUiFile,
    type ApiFile,
    type MetacodeFile,
    type UiFile
} from '../generated/ast.js';
import { generateProject } from '../generator/generate.js';
import {
    listSiblingApiFiles,
    listSiblingMcodeFiles,
    listSiblingUiFiles
} from '../project-files.js';

export {
    listSiblingApiFiles,
    listSiblingMcodeFiles,
    listSiblingUiFiles
} from '../project-files.js';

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
            if (document.uri.scheme !== 'file') {
                continue;
            }
            const fsPath = document.uri.fsPath;
            if (!fsPath.endsWith('.mcode') && !fsPath.endsWith('.api') && !fsPath.endsWith('.ui')) {
                continue;
            }
            const projectRoot = path.dirname(fsPath);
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
        const mcodeFiles = await listSiblingMcodeFiles(projectRoot);
        if (mcodeFiles.length === 0) {
            return { status: 'skipped', projectRoot, reason: 'no-files' };
        }
        const apiFiles = await listSiblingApiFiles(projectRoot);
        if (apiFiles.length > 1) {
            return {
                status: 'failed',
                projectRoot,
                message: 'Expected at most one .api file in the project directory.'
            };
        }
        const uiFiles = await listSiblingUiFiles(projectRoot);
        if (uiFiles.length > 1) {
            return {
                status: 'failed',
                projectRoot,
                message: 'Expected at most one .ui file in the project directory.'
            };
        }

        const documents: LangiumDocument[] = [];
        for (const file of [...mcodeFiles, ...apiFiles, ...uiFiles]) {
            documents.push(
                await shared.workspace.LangiumDocuments.getOrCreateDocument(URI.file(file))
            );
        }
        await shared.workspace.DocumentBuilder.build(documents, { validation: true });

        const modules: MetacodeFile[] = [];
        let api: { file: ApiFile; fsPath: string } | undefined;
        let ui: { file: UiFile; fsPath: string } | undefined;
        let errorCount = 0;
        for (const document of documents) {
            const errors = (document.diagnostics ?? []).filter((d) => d.severity === 1);
            errorCount += errors.length;
            if (errors.length > 0) {
                continue;
            }
            const ast = document.parseResult.value;
            if (isMetacodeFile(ast)) {
                modules.push(ast);
                continue;
            }
            if (isApiFile(ast)) {
                api = { file: ast, fsPath: document.uri.fsPath };
                continue;
            }
            if (isUiFile(ast)) {
                ui = { file: ast, fsPath: document.uri.fsPath };
                continue;
            }
            return { status: 'skipped', projectRoot, reason: 'invalid-ast' };
        }
        if (errorCount > 0) {
            return { status: 'skipped', projectRoot, reason: 'validation-errors', errorCount };
        }

        const result = await generateProject({ projectRoot, modules, api, ui });
        return { status: 'generated', projectRoot, written: result.written.length };
    } catch (error) {
        const message = error instanceof Error ? error.message : String(error);
        return { status: 'failed', projectRoot, message };
    } finally {
        generatingProjects.delete(projectRoot);
    }
}
