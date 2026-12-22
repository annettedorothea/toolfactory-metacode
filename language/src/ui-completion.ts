import type { LangiumDocument } from 'langium';
import { DefaultCompletionProvider } from 'langium/lsp';
import {
    CompletionItemKind,
    CompletionList,
    InsertTextFormat,
    TextEdit,
    type CompletionItem,
    type CompletionParams,
    type Position
} from 'vscode-languageserver';
import type { MetacodeUiServices } from './metacode-module.js';
import { isCommand, isUiFile, type MetacodeFile } from './generated/ast.js';
import { uiModuleName } from './ui-model.js';
import { loadUiProjectModules } from './ui-workspace.js';

type CommandExport = {
    module: string;
    name: string;
};

export class UiCompletionProvider extends DefaultCompletionProvider {
    override readonly completionOptions = { triggerCharacters: ['.'] };

    constructor(private readonly uiServices: MetacodeUiServices) {
        super(uiServices);
    }

    override async getCompletion(
        document: LangiumDocument,
        params: CompletionParams
    ): Promise<CompletionList | undefined> {
        const mapsItems = await this.commandCompletionItems(document, params.position);
        if (mapsItems) {
            return CompletionList.create(mapsItems, false);
        }
        const importItems = await this.importCompletionItems(document, params.position);
        if (importItems) {
            return CompletionList.create(importItems, false);
        }
        return super.getCompletion(document, params);
    }

    private async commandCompletionItems(
        document: LangiumDocument,
        position: Position
    ): Promise<CompletionItem[] | undefined> {
        const line = linePrefix(document, position);
        const match = /^\s*on\s+\w+\s+->\s+([\w.]*)?$/.exec(line);
        if (!match) {
            return undefined;
        }
        const typed = match[1] ?? '';
        const exports = await this.importedCommands(document);
        const items = completeCommands(exports, typed);
        const replace = typed.includes('.') ? typed.slice(typed.indexOf('.') + 1) : typed;
        return withReplace(document, position, replace, items);
    }

    private async importCompletionItems(
        document: LangiumDocument,
        position: Position
    ): Promise<CompletionItem[] | undefined> {
        const line = linePrefix(document, position);
        const match = /^\s*import\s+(\w*)?$/.exec(line);
        if (!match) {
            return undefined;
        }
        const typed = match[1] ?? '';
        const modules = await this.projectModules(document);
        const items = [...modules.keys()]
            .sort((a, b) => a.localeCompare(b))
            .map((name) => completionItem(name, CompletionItemKind.Module, 'module'));
        return withReplace(document, position, typed, items);
    }

    private async importedCommands(document: LangiumDocument): Promise<CommandExport[]> {
        const root = document.parseResult.value;
        const imported = isUiFile(root)
            ? root.imports.map((entry) => uiModuleName(entry.module))
            : [];
        if (imported.length === 0) {
            return [];
        }
        const modules = await this.projectModules(document);
        const exports: CommandExport[] = [];
        for (const name of imported) {
            const module = modules.get(name);
            if (!module) {
                continue;
            }
            for (const member of module.members) {
                if (isCommand(member)) {
                    exports.push({ module: name, name: member.name });
                }
            }
        }
        return exports.sort(
            (a, b) => a.module.localeCompare(b.module) || a.name.localeCompare(b.name)
        );
    }

    private async projectModules(document: LangiumDocument): Promise<Map<string, MetacodeFile>> {
        return loadUiProjectModules(document, this.uiServices.shared);
    }
}

function completeCommands(exports: CommandExport[], typed: string): CompletionItem[] {
    const dot = typed.indexOf('.');
    if (dot >= 0) {
        const moduleName = typed.slice(0, dot);
        const prefix = typed.slice(dot + 1);
        return exports
            .filter((entry) => entry.module === moduleName && entry.name.startsWith(prefix))
            .map((entry) =>
                completionItem(entry.name, CompletionItemKind.Function, 'command', entry.name)
            );
    }
    return exports
        .filter(
            (entry) =>
                `${entry.module}.${entry.name}`.startsWith(typed) ||
                entry.module.startsWith(typed) ||
                entry.name.startsWith(typed)
        )
        .map((entry) =>
            completionItem(
                `${entry.module}.${entry.name}`,
                CompletionItemKind.Function,
                'command',
                `${entry.module}.${entry.name}`
            )
        );
}

function completionItem(
    label: string,
    kind: CompletionItemKind,
    detail: string,
    insertText = label
): CompletionItem {
    return {
        label,
        kind,
        detail,
        insertText,
        insertTextFormat: InsertTextFormat.PlainText,
        sortText: `0-${label}`
    };
}

function withReplace(
    document: LangiumDocument,
    position: Position,
    typed: string,
    items: CompletionItem[]
): CompletionItem[] {
    const start = document.textDocument.positionAt(
        document.textDocument.offsetAt(position) - typed.length
    );
    const range = { start, end: position };
    return items.map((item) => ({
        ...item,
        textEdit: TextEdit.replace(range, item.insertText ?? item.label)
    }));
}

function linePrefix(document: LangiumDocument, position: Position): string {
    const offset = document.textDocument.offsetAt(position);
    const text = document.textDocument.getText();
    const lineStart = text.lastIndexOf('\n', offset - 1) + 1;
    return text.slice(lineStart, offset);
}
