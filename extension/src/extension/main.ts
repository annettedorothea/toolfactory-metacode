import type { LanguageClientOptions, ServerOptions } from 'vscode-languageclient/node';
import type * as vscode from 'vscode';
import * as path from 'node:path';
import { LanguageClient, TransportKind } from 'vscode-languageclient/node';
import { registerCreateDemoWorkspaceCommand } from './demo-workspace.js';
import { registerGenerateCommand } from './generate-command.js';
import { registerOpenCheatsheetCommand } from './open-cheatsheet.js';

let client: LanguageClient | undefined;

export async function activate(context: vscode.ExtensionContext): Promise<void> {
    registerCreateDemoWorkspaceCommand(context);
    registerGenerateCommand(context, () => client);
    registerOpenCheatsheetCommand(context);
    client = await startLanguageClient(context);
}

export function deactivate(): Thenable<void> | undefined {
    if (client) {
        return client.stop();
    }
    return undefined;
}

async function startLanguageClient(context: vscode.ExtensionContext): Promise<LanguageClient> {
    const serverModule = context.asAbsolutePath(path.join('out', 'language', 'main.cjs'));
    const debugOptions = {
        execArgv: [
            '--nolazy',
            `--inspect${process.env.DEBUG_BREAK ? '-brk' : ''}=${process.env.DEBUG_SOCKET || '6009'}`
        ]
    };

    const serverOptions: ServerOptions = {
        run: { module: serverModule, transport: TransportKind.ipc },
        debug: { module: serverModule, transport: TransportKind.ipc, options: debugOptions }
    };

    const clientOptions: LanguageClientOptions = {
        documentSelector: [
            { scheme: 'file', language: 'metacode' },
            { scheme: 'file', language: 'metacode-api' },
            { scheme: 'file', language: 'metacode-ui' }
        ]
    };

    const languageClient = new LanguageClient('metacode', 'Metacode', serverOptions, clientOptions);

    await languageClient.start();
    return languageClient;
}
