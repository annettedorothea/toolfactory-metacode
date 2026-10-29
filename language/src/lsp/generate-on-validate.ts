import path from 'node:path';
import { DocumentState, type LangiumDocument } from 'langium';
import type { LangiumSharedServices } from 'langium/lsp';
import { isCanonFile, type CanonFile } from '../generated/ast.js';
import { generateProject } from '../generator/generate.js';

/**
 * After a .canon document validates cleanly, regenerate into the file's directory.
 * Debounced so typing does not thrash the filesystem.
 */
export function registerGenerateOnValidate(shared: LangiumSharedServices): void {
    const timers = new Map<string, ReturnType<typeof setTimeout>>();

    shared.workspace.DocumentBuilder.onBuildPhase(DocumentState.Validated, (documents) => {
        for (const document of documents) {
            if (!document.uri.path.endsWith('.canon')) {
                continue;
            }
            const key = document.uri.toString();
            const previous = timers.get(key);
            if (previous) {
                clearTimeout(previous);
            }
            timers.set(
                key,
                setTimeout(() => {
                    timers.delete(key);
                    void runGenerate(document).catch((error) => {
                        console.error('[canon] generate failed:', error);
                    });
                }, 400)
            );
        }
    });
}

async function runGenerate(document: LangiumDocument): Promise<void> {
    const errors = (document.diagnostics ?? []).filter((d) => d.severity === 1);
    if (errors.length > 0) {
        return;
    }
    const ast = document.parseResult.value;
    if (!isCanonFile(ast)) {
        return;
    }

    const projectRoot = path.dirname(document.uri.fsPath);
    const modules: CanonFile[] = [ast];
    await generateProject({ projectRoot, modules });
}
