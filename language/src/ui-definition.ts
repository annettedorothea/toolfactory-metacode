import {
    AstUtils,
    isCompositeCstNode,
    type AstNode,
    type CstNode,
    type LangiumDocument
} from 'langium';
import { DefaultDefinitionProvider } from 'langium/lsp';
import {
    LocationLink as LocationLinkFactory,
    type CancellationToken,
    type DefinitionParams,
    type LocationLink
} from 'vscode-languageserver';
import {
    type Command,
    type MetacodeFile,
    type UiEvent,
    type UiFile,
    type UiList,
    type UiNode,
    type UiPath,
    type UiStateQuery,
    isCommand,
    isUiFile,
    isUiForm,
    isUiFormField,
    isUiIf,
    isUiLeafControl,
    isUiList,
    isUiPath
} from './generated/ast.js';
import {
    findQuery,
    itemFields,
    itemTypeDecl,
    listsOf,
    pathLast,
    queryField,
    uiModuleName
} from './ui-model.js';
import { loadUiSiblingModules } from './ui-workspace.js';
import type { MetacodeUiServices } from './metacode-module.js';

export class UiDefinitionProvider extends DefaultDefinitionProvider {
    constructor(private readonly uiServices: MetacodeUiServices) {
        super(uiServices);
    }

    override async getDefinition(
        document: LangiumDocument,
        params: DefinitionParams,
        cancelToken?: CancellationToken
    ): Promise<LocationLink[] | undefined> {
        const commandLink = await this.commandDefinition(document, params);
        if (commandLink) {
            return commandLink;
        }
        const pathLink = await this.pathDefinition(document, params);
        if (pathLink) {
            return pathLink;
        }
        return super.getDefinition(document, params, cancelToken);
    }

    private async commandDefinition(
        document: LangiumDocument,
        params: DefinitionParams
    ): Promise<LocationLink[] | undefined> {
        const root = document.parseResult.value;
        if (!isUiFile(root)) {
            return undefined;
        }
        const offset = document.textDocument.offsetAt(params.position);
        const event = eventAt(root, offset);
        if (!event?.$cstNode) {
            return undefined;
        }
        const source = commandNode(event);
        if (!source) {
            return undefined;
        }
        const module = await this.resolveModule(root, event);
        if (!module) {
            return undefined;
        }
        const target = commandMember(module, event.command);
        if (!target) {
            return undefined;
        }
        return this.linkTo(target, source);
    }

    private async pathDefinition(
        document: LangiumDocument,
        params: DefinitionParams
    ): Promise<LocationLink[] | undefined> {
        const root = document.parseResult.value;
        if (!isUiFile(root)) {
            return undefined;
        }
        const offset = document.textDocument.offsetAt(params.position);
        const modules = [...(await loadUiSiblingModules(root, this.uiServices.shared)).values()];
        const imported = root.imports.map((entry) => uiModuleName(entry.module));

        const stateQuery = stateQueryAt(root, offset);
        if (stateQuery?.$cstNode) {
            const found = findQuery(modules, imported, stateQuery.name);
            if (found) {
                return this.linkTo(found.query, stateQuery.$cstNode);
            }
        }

        const list = listAt(root, offset);
        if (list) {
            const part = listPartAt(list, offset);
            if (part) {
                const found = findQuery(modules, imported, list.query);
                if (!found) {
                    return undefined;
                }
                if (part.kind === 'query') {
                    return this.linkTo(found.query, part.node);
                }
                const field = queryField(found.query, list.field);
                return field ? this.linkTo(field, part.node) : undefined;
            }
        }

        const path = pathAt(root, offset);
        if (!path) {
            return undefined;
        }
        const part = pathPartAt(path, offset);
        if (!part) {
            return undefined;
        }
        const lists = listsOf(path);
        const listScope = [...lists].reverse().find((entry) => entry.name === path.head);
        if (listScope) {
            const found = findQuery(modules, imported, listScope.query);
            const arrayField = found ? queryField(found.query, listScope.field) : undefined;
            if (!found || !arrayField) {
                return undefined;
            }
            if (part.kind === 'head') {
                const typeDecl = itemTypeDecl(modules, arrayField);
                return typeDecl ? this.linkTo(typeDecl, part.node) : undefined;
            }
            const itemField = itemFields(modules, arrayField).find(
                (field) => field.name === (path.fields[0] ?? pathLast(path))
            );
            return itemField ? this.linkTo(itemField, part.node) : undefined;
        }

        const found = findQuery(modules, imported, path.head);
        if (!found) {
            return undefined;
        }
        if (part.kind === 'head') {
            return this.linkTo(found.query, part.node);
        }
        const field = queryField(found.query, path.fields[0] ?? '');
        return field ? this.linkTo(field, part.node) : undefined;
    }

    private async resolveModule(file: UiFile, event: UiEvent): Promise<MetacodeFile | undefined> {
        if (event.module.ref) {
            return event.module.ref;
        }
        const modules = await loadUiSiblingModules(file, this.uiServices.shared);
        return modules.get(uiModuleName(event.module));
    }

    private linkTo(target: AstNode, source: CstNode): LocationLink[] | undefined {
        const targetDocument = AstUtils.getDocument(target);
        const nameNode =
            this.uiServices.references.NameProvider.getNameNode(target) ?? target.$cstNode;
        if (!nameNode) {
            return undefined;
        }
        return [
            LocationLinkFactory.create(
                targetDocument.textDocument.uri,
                (target.$cstNode ?? nameNode).range,
                nameNode.range,
                source.range
            )
        ];
    }
}

function eventAt(file: UiFile, offset: number): UiEvent | undefined {
    for (const event of collectEvents(file)) {
        if (!event.$cstNode) {
            continue;
        }
        const node = commandNode(event);
        if (node && offset >= node.offset && offset <= node.end) {
            return event;
        }
    }
    return undefined;
}

function collectEvents(file: UiFile): UiEvent[] {
    const events: UiEvent[] = [];
    const walk = (nodes: UiNode[]) => {
        for (const node of nodes) {
            if (isUiLeafControl(node)) {
                events.push(...node.events);
                continue;
            }
            if (isUiForm(node)) {
                for (const field of node.fields) {
                    if (isUiFormField(field)) {
                        events.push(...field.events);
                    }
                }
                events.push(...node.events);
                continue;
            }
            if (isUiList(node) || isUiIf(node)) {
                walk(node.nodes);
            }
        }
    };
    walk(file.nodes);
    return events;
}

function pathAt(file: UiFile, offset: number): UiPath | undefined {
    for (const path of collectPaths(file)) {
        if (path.$cstNode && offset >= path.$cstNode.offset && offset <= path.$cstNode.end) {
            return path;
        }
    }
    return undefined;
}

function stateQueryAt(file: UiFile, offset: number): UiStateQuery | undefined {
    for (const entry of file.state?.queries ?? []) {
        const node = entry.$cstNode;
        if (node && offset >= node.offset && offset <= node.end) {
            return entry;
        }
    }
    return undefined;
}

function listAt(file: UiFile, offset: number): UiList | undefined {
    for (const list of collectLists(file)) {
        const queryNode = listQueryNode(list);
        const fieldNode = listFieldNode(list);
        if (
            (queryNode && offset >= queryNode.offset && offset <= queryNode.end) ||
            (fieldNode && offset >= fieldNode.offset && offset <= fieldNode.end)
        ) {
            return list;
        }
    }
    return undefined;
}

function collectPaths(file: UiFile): UiPath[] {
    const paths: UiPath[] = [];
    const takeSource = (source: unknown) => {
        if (isUiPath(source)) {
            paths.push(source);
        }
    };
    const walk = (nodes: UiNode[]) => {
        for (const node of nodes) {
            if (isUiLeafControl(node)) {
                for (const display of node.displays) {
                    paths.push(display.source);
                }
                for (const event of node.events) {
                    for (const binding of event.bindings?.bindings ?? []) {
                        takeSource(binding.source);
                    }
                }
                continue;
            }
            if (isUiForm(node)) {
                for (const field of node.fields) {
                    if (!isUiFormField(field)) {
                        continue;
                    }
                    for (const display of field.displays) {
                        paths.push(display.source);
                    }
                    for (const event of field.events) {
                        for (const binding of event.bindings?.bindings ?? []) {
                            takeSource(binding.source);
                        }
                    }
                }
                for (const event of node.events) {
                    for (const binding of event.bindings?.bindings ?? []) {
                        takeSource(binding.source);
                    }
                }
                continue;
            }
            if (isUiIf(node)) {
                paths.push(node.left);
                if (node.right && isUiPath(node.right)) {
                    paths.push(node.right);
                }
                walk(node.nodes);
                continue;
            }
            if (isUiList(node)) {
                walk(node.nodes);
            }
        }
    };
    walk(file.nodes);
    return paths;
}

function collectLists(file: UiFile): UiList[] {
    const lists: UiList[] = [];
    const walk = (nodes: UiNode[]) => {
        for (const node of nodes) {
            if (isUiList(node)) {
                lists.push(node);
                walk(node.nodes);
                continue;
            }
            if (isUiIf(node)) {
                walk(node.nodes);
            }
        }
    };
    walk(file.nodes);
    return lists;
}

function pathPartAt(
    path: UiPath,
    offset: number
): { kind: 'head' | 'field'; node: CstNode } | undefined {
    if (!path.$cstNode) {
        return undefined;
    }
    const head = firstLeaf(path.$cstNode, path.head);
    if (head && offset >= head.offset && offset <= head.end) {
        return { kind: 'head', node: head };
    }
    for (const field of path.fields) {
        const leaf = lastLeaf(path.$cstNode, field);
        if (leaf && offset >= leaf.offset && offset <= leaf.end) {
            return { kind: 'field', node: leaf };
        }
    }
    return undefined;
}

function listPartAt(
    list: UiList,
    offset: number
): { kind: 'query' | 'field'; node: CstNode } | undefined {
    const query = listQueryNode(list);
    if (query && offset >= query.offset && offset <= query.end) {
        return { kind: 'query', node: query };
    }
    const field = listFieldNode(list);
    if (field && offset >= field.offset && offset <= field.end) {
        return { kind: 'field', node: field };
    }
    return undefined;
}

function listQueryNode(list: UiList): CstNode | undefined {
    return listSourceNodes(list).query;
}

function listFieldNode(list: UiList): CstNode | undefined {
    return listSourceNodes(list).field;
}

function listSourceNodes(list: UiList): { query?: CstNode; field?: CstNode } {
    if (!list.$cstNode) {
        return {};
    }
    const leaves = headerLeaves(list.$cstNode);
    const from = leaves.findIndex((leaf) => leaf.text === 'from');
    if (from < 0) {
        return {};
    }
    return {
        query: leaves[from + 1],
        field: leaves[from + 3]
    };
}

function headerLeaves(node: CstNode): CstNode[] {
    const leaves = allLeaves(node);
    const brace = leaves.findIndex((leaf) => leaf.text === '{');
    return brace >= 0 ? leaves.slice(0, brace) : leaves;
}

function allLeaves(node: CstNode): CstNode[] {
    if (!isCompositeCstNode(node)) {
        return node.hidden ? [] : [node];
    }
    return node.content.flatMap((child) => allLeaves(child));
}

function commandNode(event: UiEvent): CstNode | undefined {
    const cst = event.$cstNode;
    if (!cst) {
        return undefined;
    }
    return lastLeaf(cst, event.command);
}

function firstLeaf(node: CstNode, text: string): CstNode | undefined {
    if (!node.hidden && node.text === text) {
        return node;
    }
    if (!isCompositeCstNode(node)) {
        return undefined;
    }
    for (const child of node.content) {
        const found = firstLeaf(child, text);
        if (found) {
            return found;
        }
    }
    return undefined;
}

function lastLeaf(node: CstNode, text: string): CstNode | undefined {
    if (!node.hidden && node.text === text) {
        return node;
    }
    if (!isCompositeCstNode(node)) {
        return undefined;
    }
    for (let i = node.content.length - 1; i >= 0; i--) {
        const found = lastLeaf(node.content[i]!, text);
        if (found) {
            return found;
        }
    }
    return undefined;
}

function commandMember(module: MetacodeFile, name: string): Command | undefined {
    for (const member of module.members) {
        if (isCommand(member) && member.name === name) {
            return member;
        }
    }
    return undefined;
}
