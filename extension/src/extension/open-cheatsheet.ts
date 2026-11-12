import * as fs from 'node:fs';
import * as path from 'node:path';
import * as vscode from 'vscode';

export function registerOpenCheatsheetCommand(context: vscode.ExtensionContext): void {
    const disposable = vscode.commands.registerCommand('metacode.openCheatsheet', async () => {
        const cheatsheetPath = context.asAbsolutePath(path.join('examples', 'cheatsheet.md'));
        if (!fs.existsSync(cheatsheetPath)) {
            void vscode.window.showErrorMessage(
                'Metacode: Bundled cheatsheet missing. Reinstall the extension or rebuild the VSIX.'
            );
            return;
        }

        const uri = vscode.Uri.file(cheatsheetPath);
        await vscode.commands.executeCommand('markdown.showPreviewToSide', uri);
    });
    context.subscriptions.push(disposable);
}
