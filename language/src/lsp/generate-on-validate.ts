import path from 'node:path';
import { DocumentState, type LangiumDocument } from 'langium';
import type { LangiumSharedServices } from 'langium/lsp';
import { isMetacodeFile, type MetacodeFile } from '../generated/ast.js';
import { generateProject } from '../generator/generate.js';

/**
 * After a .mcode document validates cleanly, regenerate into the file's directory.
 * Debounced so typing does not thrash the filesystem.
 */
export function registerGenerateOnValidate(shared: LangiumSharedServices): void {
    const timers = new Map<string, ReturnType<typeof setTimeout>>();

    shared.workspace.DocumentBuilder.onBuildPhase(DocumentState.Validated, (documents) => {
        for (const document of documents) {
            if (!document.uri.path.endsWith('.mcode')) {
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
                        console.error('[metacode] generate failed:', error);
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
    if (!isMetacodeFile(ast)) {
        return;
    }

    const projectRoot = path.dirname(document.uri.fsPath);
    const modules: MetacodeFile[] = [ast];
    await generateProject({ projectRoot, modules });
}
