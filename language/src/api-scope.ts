import path from 'node:path';
import type { AstNodeDescription, ReferenceInfo, Scope } from 'langium';
import { AstUtils, DefaultScopeProvider } from 'langium';
import { ApiImport, MapsClause, MetacodeFile, isMetacodeFile } from './generated/ast.js';
import type { MetacodeApiServices } from './metacode-module.js';

export class ApiScopeProvider extends DefaultScopeProvider {
    constructor(private readonly apiServices: MetacodeApiServices) {
        super(apiServices);
    }

    override getScope(context: ReferenceInfo): Scope {
        const { container, property } = context;
        if (
            (container.$type === ApiImport.$type && property === ApiImport.module) ||
            (container.$type === MapsClause.$type && property === MapsClause.module)
        ) {
            return this.siblingModuleScope(context);
        }
        return super.getScope(context);
    }

    private siblingModuleScope(context: ReferenceInfo): Scope {
        const document = AstUtils.getDocument(context.container);
        if (document.uri.scheme !== 'file') {
            return this.getGlobalScope(MetacodeFile.$type, context);
        }
        const projectRoot = path.dirname(document.uri.fsPath);
        const byUri = new Map<string, AstNodeDescription>();
        for (const description of this.indexManager.allElements(MetacodeFile.$type)) {
            if (
                description.documentUri.scheme === 'file' &&
                path.dirname(description.documentUri.fsPath) === projectRoot
            ) {
                byUri.set(description.documentUri.toString(), description);
            }
        }
        for (const loaded of this.apiServices.shared.workspace.LangiumDocuments.all) {
            if (loaded.uri.scheme !== 'file' || path.dirname(loaded.uri.fsPath) !== projectRoot) {
                continue;
            }
            const ast = loaded.parseResult.value;
            if (isMetacodeFile(ast) && !byUri.has(loaded.uri.toString())) {
                byUri.set(
                    loaded.uri.toString(),
                    this.descriptions.createDescription(ast, ast.name, loaded)
                );
            }
        }
        return this.createScope(byUri.values());
    }
}
