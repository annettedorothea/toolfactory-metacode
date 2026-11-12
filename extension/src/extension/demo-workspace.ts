import * as fs from 'node:fs';
import * as path from 'node:path';
import * as vscode from 'vscode';

export function registerCreateDemoWorkspaceCommand(context: vscode.ExtensionContext): void {
    const disposable = vscode.commands.registerCommand('metacode.createDemoWorkspace', async () => {
        const targetUri = await pickDemoWorkspaceTarget();
        if (!targetUri) {
            return;
        }

        const targetDir = targetUri.fsPath;
        const marker = path.join(targetDir, 'todo-api', 'app', 'todo.mcode');
        if (fs.existsSync(marker)) {
            const overwrite = await vscode.window.showWarningMessage(
                'Metacode: Target folder already contains todo-api/app/todo.mcode. Overwrite demo files?',
                { modal: true },
                'Overwrite'
            );
            if (overwrite !== 'Overwrite') {
                return;
            }
        } else {
            const entries = fs.existsSync(targetDir) ? fs.readdirSync(targetDir) : [];
            const meaningful = entries.filter((name) => name !== '.DS_Store');
            if (meaningful.length > 0) {
                const proceed = await vscode.window.showWarningMessage(
                    'Metacode: Target folder is not empty. Copy demo mini-monorepo into it?',
                    { modal: true },
                    'Copy'
                );
                if (proceed !== 'Copy') {
                    return;
                }
            }
        }

        const sourceDir = context.asAbsolutePath('examples');
        if (!fs.existsSync(path.join(sourceDir, 'todo-api', 'app', 'todo.mcode'))) {
            void vscode.window.showErrorMessage(
                'Metacode: Bundled examples folder missing. Reinstall the extension or rebuild the VSIX.'
            );
            return;
        }

        try {
            fs.cpSync(sourceDir, targetDir, {
                recursive: true,
                filter: (src) => {
                    const base = path.basename(src);
                    return (
                        base !== 'node_modules' &&
                        base !== 'out' &&
                        base !== 'dist' &&
                        base !== 'playwright-report' &&
                        base !== 'test-results' &&
                        !base.endsWith('.tsbuildinfo') &&
                        !base.endsWith('.sqlite')
                    );
                }
            });
        } catch (error) {
            const message = error instanceof Error ? error.message : String(error);
            void vscode.window.showErrorMessage(
                `Metacode: Failed to create demo workspace: ${message}`
            );
            return;
        }

        const openFolder = 'Open folder';
        const choice = await vscode.window.showInformationMessage(
            `Metacode: Todo demo ready in ${targetDir}. Run npm run setup, then open todo-api/app/todo.mcode. See cheatsheet.md for the language overview.`,
            openFolder
        );
        if (choice === openFolder) {
            await vscode.commands.executeCommand('vscode.openFolder', targetUri, {
                forceNewWindow: false
            });
        }
    });
    context.subscriptions.push(disposable);
}

async function pickDemoWorkspaceTarget(): Promise<vscode.Uri | undefined> {
    const picked = await vscode.window.showOpenDialog({
        canSelectFiles: false,
        canSelectFolders: true,
        canSelectMany: false,
        openLabel: 'Create Metacode demo workspace here'
    });
    if (picked?.[0]) {
        return picked[0];
    }

    return undefined;
}
