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
    type CanonFile,
    type EffectCall,
    type NamedType,
    type OperationLink,
    CanonFile as CanonFileType,
    EffectCall as EffectCallType,
    EffectFunction,
    Import,
    isEffects,
    isOperation,
    isRead,
    isTypeDecl,
    NamedType as NamedTypeType,
    Operation,
    OperationLink as OperationLinkType,
    TypeDecl
} from './generated/ast.js';
import type { CanonServices } from './canon-module.js';

export class CanonScopeComputation extends DefaultScopeComputation {
    override async collectExportedSymbols(
        document: LangiumDocument,
        cancelToken = Cancellation.CancellationToken.None
    ): Promise<AstNodeDescription[]> {
        const model = document.parseResult.value as CanonFile;
        const exports: AstNodeDescription[] = [];

        this.addExportedSymbol(model, exports, document);

        for (const member of model.members) {
            await interruptAndCheck(cancelToken);
            if (isTypeDecl(member) || isOperation(member) || isRead(member)) {
                this.addExportedSymbol(member, exports, document);
            } else if (isEffects(member)) {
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
        const model = document.parseResult.value as CanonFile;
        const symbols = new MultiMap<AstNode, AstNodeDescription>();

        for (const member of model.members) {
            await interruptAndCheck(cancelToken);
            if (isTypeDecl(member) || isOperation(member) || isRead(member)) {
                symbols.add(
                    model,
                    this.descriptions.createDescription(member, member.name, document)
                );
            } else if (isEffects(member)) {
                for (const fn of member.functions) {
                    symbols.add(model, this.descriptions.createDescription(fn, fn.name, document));
                }
            }
        }

        return symbols;
    }
}

export class CanonScopeProvider extends DefaultScopeProvider {
    constructor(services: CanonServices) {
        super(services);
    }

    override getScope(context: ReferenceInfo): Scope {
        const { container, property } = context;

        if (this.isModuleReference(container, property)) {
            return this.getGlobalScope(CanonFileType.$type, context);
        }

        if (EffectCallType.$type === container.$type && property === EffectCallType.effect) {
            return this.scopeMembers(
                context,
                EffectFunction.$type,
                (container as EffectCall).module
            );
        }
        if (NamedTypeType.$type === container.$type && property === NamedTypeType.decl) {
            return this.scopeMembers(context, TypeDecl.$type, (container as NamedType).module);
        }
        if (
            OperationLinkType.$type === container.$type &&
            property === OperationLinkType.operation
        ) {
            return this.scopeMembers(context, Operation.$type, (container as OperationLink).module);
        }

        return super.getScope(context);
    }

    private isModuleReference(container: AstNode, property: string): boolean {
        return (
            (Import.$type === container.$type && property === Import.module) ||
            (EffectCallType.$type === container.$type && property === EffectCallType.module) ||
            (NamedTypeType.$type === container.$type && property === NamedTypeType.module) ||
            (OperationLinkType.$type === container.$type && property === OperationLinkType.module)
        );
    }

    private scopeMembers(
        context: ReferenceInfo,
        nodeType: string,
        moduleRef: Reference<CanonFile> | undefined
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
        const file = document.parseResult.value as CanonFile;
        const uris = new Set<string>([document.uri.toString()]);

        for (const imp of file.imports) {
            const uri = this.resolveModuleUri(imp.module);
            if (uri) {
                uris.add(uri);
            }
        }

        return uris;
    }

    private resolveModuleUri(moduleRef: Reference<CanonFile>): string | undefined {
        if (moduleRef.ref) {
            return AstUtils.getDocument(moduleRef.ref).uri.toString();
        }

        const name = moduleRef.$refText;
        if (!name) {
            return undefined;
        }

        const match = this.indexManager
            .allElements(CanonFileType.$type)
            .find((d) => d.name === name);
        return match?.documentUri.toString();
    }
}
