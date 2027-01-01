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
import {
    isCommand,
    isQuery,
    isUiFile,
    type Field,
    type MetacodeFile,
    type Query
} from './generated/ast.js';
import {
    fieldIsArray,
    findQuery,
    itemFields,
    pathObjectFields,
    primitiveUiType,
    queryField,
    uiModuleName,
    type UiListScope
} from './ui-model.js';
import { loadUiProjectModules } from './ui-workspace.js';

type CommandExport = {
    module: string;
    name: string;
};

type QueryExport = {
    module: string;
    query: Query;
};

type PathMatch = {
    typed: string;
    heads: 'queries' | 'paths';
    compare: boolean;
    builtins: boolean;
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
        const stateItems = await this.stateCompletionItems(document, params.position);
        if (stateItems) {
            return CompletionList.create(stateItems, false);
        }
        const pathItems = await this.pathCompletionItems(document, params.position);
        if (pathItems) {
            return CompletionList.create(pathItems, false);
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

    private async stateCompletionItems(
        document: LangiumDocument,
        position: Position
    ): Promise<CompletionItem[] | undefined> {
        const typed = stateTypedPrefix(document, position);
        if (typed === undefined) {
            return undefined;
        }
        const queries = await this.importedQueries(document);
        const items = queries
            .filter((entry) => entry.query.name.startsWith(typed))
            .map((entry) =>
                completionItem(entry.query.name, CompletionItemKind.Interface, 'query')
            );
        return withReplace(document, position, typed, uniqueByLabel(items));
    }

    private async pathCompletionItems(
        document: LangiumDocument,
        position: Position
    ): Promise<CompletionItem[] | undefined> {
        const match = pathCompletionMatch(linePrefix(document, position));
        if (!match) {
            return undefined;
        }
        const typed = match.typed;
        if (typed.includes('.')) {
            const head = typed.slice(0, typed.indexOf('.'));
            if (isBuiltinHead(head)) {
                return undefined;
            }
        } else if (match.builtins && isBuiltinPrefix(typed)) {
            return undefined;
        }

        const items = await this.completePath(document, position, match);
        if (
            match.compare &&
            !typed.includes('.') &&
            items.length === 0 &&
            ('true'.startsWith(typed) || 'false'.startsWith(typed))
        ) {
            return undefined;
        }
        const replace = typed.includes('.') ? typed.slice(typed.indexOf('.') + 1) : typed;
        return withReplace(document, position, replace, items);
    }

    private async completePath(
        document: LangiumDocument,
        position: Position,
        match: PathMatch
    ): Promise<CompletionItem[]> {
        const typed = match.typed;
        const queries = declaredQueries(document, await this.importedQueries(document));
        const modules = [...(await this.projectModules(document)).values()];
        const imported = importedModuleNames(document);
        const lists = listScopesFromText(
            document.textDocument.getText(),
            document.textDocument.offsetAt(position)
        );
        const dot = typed.indexOf('.');
        if (dot < 0) {
            const items: CompletionItem[] = [];
            if (match.heads === 'paths') {
                for (const list of lists) {
                    if (list.name.startsWith(typed)) {
                        items.push(completionItem(list.name, CompletionItemKind.Variable, 'list'));
                    }
                }
            }
            for (const entry of queries) {
                if (entry.query.name.startsWith(typed)) {
                    items.push(
                        completionItem(entry.query.name, CompletionItemKind.Interface, 'query')
                    );
                }
            }
            if (match.compare) {
                for (const literal of ['true', 'false']) {
                    if (literal.startsWith(typed)) {
                        items.push(completionItem(literal, CompletionItemKind.Keyword, 'boolean'));
                    }
                }
            }
            if (match.builtins) {
                for (const builtin of ['event', 'form', 'control']) {
                    if (builtin.startsWith(typed)) {
                        items.push(completionItem(builtin, CompletionItemKind.Keyword, 'source'));
                    }
                }
            }
            return uniqueByLabel(items);
        }

        const parts = typed.split('.');
        const prefix = parts[parts.length - 1] ?? '';
        const walked = parts.slice(0, -1);
        const head = walked[0] ?? '';
        if (match.heads === 'queries' || walked.length <= 1) {
            const fields = fieldsForHead(
                head,
                queries,
                modules,
                imported,
                lists,
                match.heads === 'queries'
            );
            return fields
                .filter((field) => field.name.startsWith(prefix))
                .map((field) =>
                    completionItem(field.name, CompletionItemKind.Field, fieldDetail(field))
                );
        }
        return pathObjectFields({ head, fields: walked.slice(1) }, modules, imported, lists)
            .filter((field) => field.name.startsWith(prefix))
            .map((field) => completionItem(field.name, CompletionItemKind.Field, field.detail));
    }

    private async importedCommands(document: LangiumDocument): Promise<CommandExport[]> {
        const imported = importedModuleNames(document);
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

    private async importedQueries(document: LangiumDocument): Promise<QueryExport[]> {
        const imported = importedModuleNames(document);
        if (imported.length === 0) {
            return [];
        }
        const modules = await this.projectModules(document);
        const exports: QueryExport[] = [];
        for (const name of imported) {
            const module = modules.get(name);
            if (!module) {
                continue;
            }
            for (const member of module.members) {
                if (isQuery(member)) {
                    exports.push({ module: name, query: member });
                }
            }
        }
        return exports.sort(
            (a, b) => a.module.localeCompare(b.module) || a.query.name.localeCompare(b.query.name)
        );
    }

    private async projectModules(document: LangiumDocument): Promise<Map<string, MetacodeFile>> {
        return loadUiProjectModules(document, this.uiServices.shared);
    }
}

function pathCompletionMatch(line: string): PathMatch | undefined {
    const listFrom = /^\s*list\s+\S+\s+from\s+([\w.]*)$/.exec(line);
    if (listFrom) {
        return { typed: listFrom[1] ?? '', heads: 'queries', compare: false, builtins: false };
    }
    const displayFrom = /^\s*(?:value|checked|label)\s+from\s+([\w.]*)$/.exec(line);
    if (displayFrom) {
        return { typed: displayFrom[1] ?? '', heads: 'paths', compare: false, builtins: false };
    }
    const ifPath = /^\s*if\s+([\w.]*)$/.exec(line);
    if (ifPath) {
        return { typed: ifPath[1] ?? '', heads: 'paths', compare: false, builtins: false };
    }
    const compare = /(?:==|!=)\s*([\w.]*)$/.exec(line);
    if (compare) {
        return { typed: compare[1] ?? '', heads: 'paths', compare: true, builtins: false };
    }
    const bindingFrom = /\bfrom\s+([\w.]*)$/.exec(line);
    if (bindingFrom) {
        return { typed: bindingFrom[1] ?? '', heads: 'paths', compare: false, builtins: true };
    }
    return undefined;
}

function fieldsForHead(
    head: string,
    queries: QueryExport[],
    modules: MetacodeFile[],
    imported: string[],
    lists: UiListScope[],
    arraysOnly: boolean
): Field[] {
    const list = [...lists].reverse().find((entry) => entry.name === head);
    if (list) {
        const found = findQuery(modules, imported, list.query);
        const arrayField = found ? queryField(found.query, list.field) : undefined;
        if (!found || !arrayField) {
            return [];
        }
        return itemFields(modules, arrayField).filter((field) => primitiveUiType(field));
    }
    const exported = queries.find((entry) => entry.query.name === head);
    const found = exported ?? findQuery(modules, imported, head);
    if (!found) {
        return [];
    }
    const fields = found.query.returnType.fields;
    if (arraysOnly) {
        return fields.filter((field) => fieldIsArray(field));
    }
    return fields;
}

function fieldDetail(field: Field): string {
    if (fieldIsArray(field)) {
        return 'array';
    }
    return primitiveUiType(field) ?? 'field';
}

function declaredQueries(document: LangiumDocument, queries: QueryExport[]): QueryExport[] {
    const root = document.parseResult.value;
    if (!isUiFile(root) || !root.state) {
        return queries;
    }
    const names = new Set(root.state.queries.map((entry) => entry.name));
    return queries.filter((entry) => names.has(entry.query.name));
}

function stateTypedPrefix(document: LangiumDocument, position: Position): string | undefined {
    const offset = document.textDocument.offsetAt(position);
    const before = document.textDocument.getText().slice(0, offset);
    const start = before.lastIndexOf('state');
    if (start < 0) {
        return undefined;
    }
    const block = before.slice(start);
    if (!/^state\s*\{[^}]*$/.test(block)) {
        return undefined;
    }
    const match = /([A-Za-z_]\w*)?$/.exec(block);
    return match?.[1] ?? '';
}

function importedModuleNames(document: LangiumDocument): string[] {
    const root = document.parseResult.value;
    if (isUiFile(root)) {
        return root.imports
            .map((entry) => uiModuleName(entry.module))
            .filter((name) => name !== '');
    }
    const names: string[] = [];
    for (const line of document.textDocument.getText().split('\n')) {
        const match = /^\s*import\s+(\w+)/.exec(line);
        if (match?.[1]) {
            names.push(match[1]);
        }
    }
    return names;
}

function listScopesFromText(text: string, offset: number): UiListScope[] {
    const before = text.slice(0, offset);
    const stack: Array<UiListScope | undefined> = [];
    const pattern = /list\s+([A-Za-z_]\w*)\s+from\s+([A-Za-z_]\w*)\.([A-Za-z_]\w*)\s*\{|[{}]/g;
    let match: RegExpExecArray | null;
    while ((match = pattern.exec(before))) {
        if (match[0] === '{') {
            stack.push(undefined);
            continue;
        }
        if (match[0] === '}') {
            stack.pop();
            continue;
        }
        stack.push({ name: match[1]!, query: match[2]!, field: match[3]! });
    }
    return stack.filter((entry): entry is UiListScope => entry !== undefined);
}

function isBuiltinHead(head: string): boolean {
    return head === 'event' || head === 'form' || head === 'control';
}

function isBuiltinPrefix(typed: string): boolean {
    return typed.length > 0 && ['event', 'form', 'control'].some((name) => name.startsWith(typed));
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

function uniqueByLabel(items: CompletionItem[]): CompletionItem[] {
    const seen = new Set<string>();
    return items.filter((item) => {
        if (seen.has(item.label)) {
            return false;
        }
        seen.add(item.label);
        return true;
    });
}

function linePrefix(document: LangiumDocument, position: Position): string {
    const offset = document.textDocument.offsetAt(position);
    const text = document.textDocument.getText();
    const lineStart = text.lastIndexOf('\n', offset - 1) + 1;
    return text.slice(lineStart, offset);
}
