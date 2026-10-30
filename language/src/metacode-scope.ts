import type {
    AstNode,
    AstNodeDescription,
    LangiumDocument,
    LocalSymbols,
    Reference,
    ReferenceInfo,
    Scope
} from 'langium';
import {
    AstUtils,
    Cancellation,
    DefaultScopeComputation,
    DefaultScopeProvider,
    EMPTY_SCOPE,
    interruptAndCheck,
    MultiMap
} from 'langium';
import {
    type MetacodeFile,
    type EffectCall,
    type GatewayCall,
    type NamedType,
    type CommandLink,
    MetacodeFile as MetacodeFileType,
    EffectCall as EffectCallType,
    GatewayCall as GatewayCallType,
    EffectFunction,
    GatewayFunction,
    Import,
    isEffects,
    isGateways,
    isCommand,
    isQuery,
    isTypeDecl,
    NamedType as NamedTypeType,
    Command,
    CommandLink as CommandLinkType,
    TypeDecl
} from './generated/ast.js';
import type { MetacodeServices } from './metacode-module.js';

export class MetacodeScopeComputation extends DefaultScopeComputation {
    override async collectExportedSymbols(
        document: LangiumDocument,
        cancelToken = Cancellation.CancellationToken.None
    ): Promise<AstNodeDescription[]> {
        const model = document.parseResult.value as MetacodeFile;
        const exports: AstNodeDescription[] = [];

        this.addExportedSymbol(model, exports, document);

        for (const member of model.members) {
            await interruptAndCheck(cancelToken);
            if (isTypeDecl(member) || isCommand(member) || isQuery(member)) {
                this.addExportedSymbol(member, exports, document);
            } else if (isEffects(member)) {
                for (const fn of member.functions) {
                    this.addExportedSymbol(fn, exports, document);
                }
            } else if (isGateways(member)) {
                for (const fn of member.functions) {
                    this.addExportedSymbol(fn, exports, document);
                }
            }
        }

        return exports;
    }

    override async collectLocalSymbols(
        document: LangiumDocument,
        cancelToken = Cancellation.CancellationToken.None
    ): Promise<LocalSymbols> {
        const model = document.parseResult.value as MetacodeFile;
        const symbols = new MultiMap<AstNode, AstNodeDescription>();

        for (const member of model.members) {
            await interruptAndCheck(cancelToken);
            if (isTypeDecl(member) || isCommand(member) || isQuery(member)) {
                symbols.add(
                    model,
                    this.descriptions.createDescription(member, member.name, document)
                );
            } else if (isEffects(member) || isGateways(member)) {
                for (const fn of member.functions) {
                    symbols.add(model, this.descriptions.createDescription(fn, fn.name, document));
                }
            }
        }

        return symbols;
    }
}

export class MetacodeScopeProvider extends DefaultScopeProvider {
    constructor(services: MetacodeServices) {
        super(services);
    }

    override getScope(context: ReferenceInfo): Scope {
        const { container, property } = context;

        if (this.isModuleReference(container, property)) {
            return this.getGlobalScope(MetacodeFileType.$type, context);
        }

        if (EffectCallType.$type === container.$type && property === EffectCallType.effect) {
            return this.scopeMembers(
                context,
                EffectFunction.$type,
                (container as EffectCall).module
            );
        }
        if (GatewayCallType.$type === container.$type && property === GatewayCallType.gateway) {
            return this.scopeMembers(
                context,
                GatewayFunction.$type,
                (container as GatewayCall).module
            );
        }
        if (NamedTypeType.$type === container.$type && property === NamedTypeType.decl) {
            return this.scopeMembers(context, TypeDecl.$type, (container as NamedType).module);
        }
        if (CommandLinkType.$type === container.$type && property === CommandLinkType.command) {
            return this.scopeMembers(context, Command.$type, (container as CommandLink).module);
        }

        return super.getScope(context);
    }

    private isModuleReference(container: AstNode, property: string): boolean {
        return (
            (Import.$type === container.$type && property === Import.module) ||
            (EffectCallType.$type === container.$type && property === EffectCallType.module) ||
            (GatewayCallType.$type === container.$type && property === GatewayCallType.module) ||
            (NamedTypeType.$type === container.$type && property === NamedTypeType.module) ||
            (CommandLinkType.$type === container.$type && property === CommandLinkType.module)
        );
    }

    private scopeMembers(
        context: ReferenceInfo,
        nodeType: string,
        moduleRef: Reference<MetacodeFile> | undefined
    ): Scope {
        if (moduleRef) {
            const uri = this.resolveModuleUri(moduleRef);
            if (!uri) {
                return EMPTY_SCOPE;
            }
            return this.createScope(this.indexManager.allElements(nodeType, new Set([uri])));
        }

        const uris = this.visibleModuleUris(context.container);
        return this.createScope(this.indexManager.allElements(nodeType, uris));
    }

    private visibleModuleUris(node: AstNode): Set<string> {
        const document = AstUtils.getDocument(node);
        const file = document.parseResult.value as MetacodeFile;
        const uris = new Set<string>([document.uri.toString()]);

        for (const imp of file.imports) {
            const uri = this.resolveModuleUri(imp.module);
            if (uri) {
                uris.add(uri);
            }
        }

        return uris;
    }

    private resolveModuleUri(moduleRef: Reference<MetacodeFile>): string | undefined {
        if (moduleRef.ref) {
            return AstUtils.getDocument(moduleRef.ref).uri.toString();
        }

        const name = moduleRef.$refText;
        if (!name) {
            return undefined;
        }

        const match = this.indexManager
            .allElements(MetacodeFileType.$type)
            .find((d) => d.name === name);
        return match?.documentUri.toString();
    }
}
