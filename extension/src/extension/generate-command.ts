import * as path from 'node:path';
import * as vscode from 'vscode';
import { ExecuteCommandRequest, type LanguageClient } from 'vscode-languageclient/node';

const METACODE_GENERATE_UI_COMMAND = 'metacode.generate';
const METACODE_GENERATE_LSP_COMMAND = '_metacode.generate';

type GenerateProjectOutcome =
    | { status: 'generated'; projectRoot: string; written: number }
    | {
          status: 'skipped';
          projectRoot: string;
          reason: 'no-files' | 'validation-errors' | 'busy' | 'invalid-ast';
          errorCount?: number;
      }
    | { status: 'failed'; projectRoot: string; message: string };

type MetacodeGenerateCommandResult = {
    outcomes: GenerateProjectOutcome[];
};

export function registerGenerateCommand(
    context: vscode.ExtensionContext,
    getClient: () => LanguageClient | undefined
): void {
    const disposable = vscode.commands.registerCommand(METACODE_GENERATE_UI_COMMAND, async () => {
        const client = getClient();
        if (!client) {
            void vscode.window.showErrorMessage('Metacode: Language client is not ready.');
            return;
        }

        const mcodeFiles = await vscode.workspace.findFiles('**/*.mcode', '**/node_modules/**');
        const apiFiles = await vscode.workspace.findFiles('**/*.api', '**/node_modules/**');
        const uiFiles = await vscode.workspace.findFiles('**/*.ui', '**/node_modules/**');
        const files = [...mcodeFiles, ...apiFiles, ...uiFiles];
        if (files.length === 0) {
            void vscode.window.showInformationMessage(
                'Metacode: No .mcode files in this workspace.'
            );
            return;
        }

        const projectRoots = [...new Set(files.map((uri) => path.dirname(uri.fsPath)))].sort();

        try {
            const result = (await client.sendRequest(ExecuteCommandRequest.type, {
                command: METACODE_GENERATE_LSP_COMMAND,
                arguments: [projectRoots]
            })) as MetacodeGenerateCommandResult | undefined;

            const outcomes = result?.outcomes ?? [];
            const generated = outcomes.filter((o) => o.status === 'generated');
            const skipped = outcomes.filter((o) => o.status === 'skipped');
            const failed = outcomes.filter((o) => o.status === 'failed');

            for (const outcome of skipped) {
                if (outcome.reason === 'validation-errors') {
                    console.warn(
                        `[metacode] skipped ${outcome.projectRoot}: ${outcome.errorCount ?? 0} validation error(s)`
                    );
                }
            }
            for (const outcome of failed) {
                console.error(`[metacode] failed ${outcome.projectRoot}: ${outcome.message}`);
            }

            const parts: string[] = [];
            if (generated.length > 0) {
                parts.push(`${generated.length} generated`);
            }
            if (skipped.length > 0) {
                const withErrors = skipped.filter((o) => o.reason === 'validation-errors').length;
                parts.push(
                    withErrors > 0
                        ? `${skipped.length} skipped (${withErrors} with errors)`
                        : `${skipped.length} skipped`
                );
            }
            if (failed.length > 0) {
                parts.push(`${failed.length} failed`);
            }

            const summary =
                parts.length > 0
                    ? `Metacode: ${parts.join(', ')}.`
                    : 'Metacode: Nothing to generate.';

            if (failed.length > 0) {
                void vscode.window.showErrorMessage(summary);
            } else if (skipped.some((o) => o.reason === 'validation-errors')) {
                void vscode.window.showWarningMessage(summary);
            } else {
                void vscode.window.showInformationMessage(summary);
            }
        } catch (error) {
            const message = error instanceof Error ? error.message : String(error);
            void vscode.window.showErrorMessage(`Metacode: Generate failed: ${message}`);
        }
    });
    context.subscriptions.push(disposable);
}
