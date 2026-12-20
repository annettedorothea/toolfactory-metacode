import { AstUtils, isCompositeCstNode, type CstNode, type LangiumDocument } from 'langium';
import { DefaultDefinitionProvider } from 'langium/lsp';
import {
    LocationLink as LocationLinkFactory,
    type CancellationToken,
    type DefinitionParams,
    type LocationLink
} from 'vscode-languageserver';
import {
    type ApiFile,
    type Command,
    type MapsClause,
    type MetacodeFile,
    type Query,
    isApiFile,
    isCommand,
    isMapsClause,
    isQuery
} from './generated/ast.js';
import { apiModuleName } from './api-model.js';
import { loadSiblingModules } from './api-workspace.js';
import type { MetacodeApiServices } from './metacode-module.js';

export class ApiDefinitionProvider extends DefaultDefinitionProvider {
    constructor(private readonly apiServices: MetacodeApiServices) {
        super(apiServices);
    }

    override async getDefinition(
        document: LangiumDocument,
        params: DefinitionParams,
        cancelToken?: CancellationToken
    ): Promise<LocationLink[] | undefined> {
        const mapsLink = await this.mapsOperationDefinition(document, params);
        if (mapsLink) {
            return mapsLink;
        }
        return super.getDefinition(document, params, cancelToken);
    }

    private async mapsOperationDefinition(
        document: LangiumDocument,
        params: DefinitionParams
    ): Promise<LocationLink[] | undefined> {
        const root = document.parseResult.value;
        if (!isApiFile(root)) {
            return undefined;
        }
        const offset = document.textDocument.offsetAt(params.position);
        const maps = mapsClauseAt(root, offset);
        if (!maps?.$cstNode) {
            return undefined;
        }
        const source = operationNode(maps);
        if (!source) {
            return undefined;
        }
        const module = await this.resolveMapsModule(root, maps);
        if (!module) {
            return undefined;
        }
        const target = domainMember(module, maps.operation);
        if (!target) {
            return undefined;
        }
        const targetDocument = AstUtils.getDocument(target);
        const nameNode =
            this.apiServices.references.NameProvider.getNameNode(target) ?? target.$cstNode;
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

    private async resolveMapsModule(
        file: ApiFile,
        maps: MapsClause
    ): Promise<MetacodeFile | undefined> {
        if (maps.module.ref) {
            return maps.module.ref;
        }
        const modules = await loadSiblingModules(file, this.apiServices.shared);
        return modules.get(apiModuleName(maps.module));
    }
}

function mapsClauseAt(file: ApiFile, offset: number): MapsClause | undefined {
    for (const operation of file.operations) {
        for (const member of operation.members) {
            if (!isMapsClause(member) || !member.$cstNode) {
                continue;
            }
            const node = operationNode(member);
            if (node && offset >= node.offset && offset <= node.end) {
                return member;
            }
        }
    }
    return undefined;
}

function operationNode(maps: MapsClause): CstNode | undefined {
    const cst = maps.$cstNode;
    if (!cst) {
        return undefined;
    }
    return findOperationLeaf(cst, maps.operation);
}

function findOperationLeaf(node: CstNode, operation: string): CstNode | undefined {
    if (!node.hidden && node.text === operation) {
        return node;
    }
    if (!isCompositeCstNode(node)) {
        return undefined;
    }
    for (let i = node.content.length - 1; i >= 0; i--) {
        const found = findOperationLeaf(node.content[i]!, operation);
        if (found) {
            return found;
        }
    }
    return undefined;
}

function domainMember(module: MetacodeFile, name: string): Command | Query | undefined {
    for (const member of module.members) {
        if ((isCommand(member) || isQuery(member)) && member.name === name) {
            return member;
        }
    }
    return undefined;
}
