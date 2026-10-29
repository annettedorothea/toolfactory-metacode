import * as fs from 'node:fs';
import * as path from 'node:path';
import * as vscode from 'vscode';

export function registerCreateDemoWorkspaceCommand(context: vscode.ExtensionContext): void {
    const disposable = vscode.commands.registerCommand('canon.createDemoWorkspace', async () => {
        const targetUri = await pickDemoWorkspaceTarget();
        if (!targetUri) {
            return;
        }

        const targetDir = targetUri.fsPath;
        const marker = path.join(targetDir, 'todo.canon');
        if (fs.existsSync(marker)) {
            const overwrite = await vscode.window.showWarningMessage(
                'Canon: Target folder already contains todo.canon. Overwrite demo files?',
                { modal: true },
                'Overwrite'
            );
            if (overwrite !== 'Overwrite') {
                return;
            }
        }

        const sourceDir = context.asAbsolutePath(path.join('examples', 'todo'));
        if (!fs.existsSync(sourceDir)) {
            void vscode.window.showErrorMessage(
                'Canon: Bundled examples/todo folder missing. Reinstall the extension or rebuild the VSIX.'
            );
            return;
        }

        try {
            fs.cpSync(sourceDir, targetDir, {
                recursive: true,
                filter: (src) => {
                    const base = path.basename(src);
                    return (
                        base !== 'node_modules' && base !== 'out' && !base.endsWith('.tsbuildinfo')
                    );
                }
            });
        } catch (error) {
            const message = error instanceof Error ? error.message : String(error);
            void vscode.window.showErrorMessage(
                `Canon: Failed to create demo workspace: ${message}`
            );
            return;
        }

        const openFolder = 'Open folder';
        const choice = await vscode.window.showInformationMessage(
            `Canon: Todo demo ready in ${targetDir}. Open todo.canon with the Canon extension to (re)generate src/generated.`,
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
        openLabel: 'Create Canon demo workspace here'
    });
    if (picked?.[0]) {
        return picked[0];
    }

    const folder = vscode.workspace.workspaceFolders?.[0];
    if (folder && !fs.existsSync(path.join(folder.uri.fsPath, 'todo.canon'))) {
        const useWorkspace = await vscode.window.showQuickPick(
            [{ label: 'Use current workspace folder', folder }],
            { placeHolder: 'No folder selected — use open workspace?' }
        );
        if (useWorkspace) {
            return useWorkspace.folder.uri;
        }
    }

    return undefined;
}
