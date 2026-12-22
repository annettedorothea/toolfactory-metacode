import { AstUtils, isCompositeCstNode, type CstNode, type LangiumDocument } from 'langium';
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
    isCommand,
    isUiFile,
    isUiForm,
    isUiFormField,
    isUiIf,
    isUiLeafControl,
    isUiList
} from './generated/ast.js';
import { uiModuleName } from './ui-model.js';
import type { UiNode } from './generated/ast.js';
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

    private async resolveModule(file: UiFile, event: UiEvent): Promise<MetacodeFile | undefined> {
        if (event.module.ref) {
            return event.module.ref;
        }
        const modules = await loadUiSiblingModules(file, this.uiServices.shared);
        return modules.get(uiModuleName(event.module));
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

function commandNode(event: UiEvent): CstNode | undefined {
    const cst = event.$cstNode;
    if (!cst) {
        return undefined;
    }
    return findCommandLeaf(cst, event.command);
}

function findCommandLeaf(node: CstNode, command: string): CstNode | undefined {
    if (!node.hidden && node.text === command) {
        return node;
    }
    if (!isCompositeCstNode(node)) {
        return undefined;
    }
    for (let i = node.content.length - 1; i >= 0; i--) {
        const found = findCommandLeaf(node.content[i]!, command);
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
