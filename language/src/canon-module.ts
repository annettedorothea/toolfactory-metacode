import { type Module, inject } from 'langium';
import { createDefaultModule, createDefaultSharedModule, type DefaultSharedModuleContext, type LangiumServices, type LangiumSharedServices, type PartialLangiumServices } from 'langium/lsp';
import { CanonGeneratedModule, CanonGeneratedSharedModule } from './generated/module.js';
import { CanonScopeComputation, CanonScopeProvider } from './canon-scope.js';
import { CanonValidator, registerValidationChecks } from './canon-validator.js';

export type CanonAddedServices = {
    validation: {
        CanonValidator: CanonValidator
    }
}

export type CanonServices = LangiumServices & CanonAddedServices

export const CanonModule: Module<CanonServices, PartialLangiumServices & CanonAddedServices> = {
    references: {
        ScopeComputation: (services) => new CanonScopeComputation(services),
        ScopeProvider: (services) => new CanonScopeProvider(services)
    },
    validation: {
        CanonValidator: () => new CanonValidator()
    }
};

export function createCanonServices(context: DefaultSharedModuleContext): {
    shared: LangiumSharedServices,
    Canon: CanonServices
} {
    const shared = inject(
        createDefaultSharedModule(context),
        CanonGeneratedSharedModule
    );
    const Canon = inject(
        createDefaultModule({ shared }),
        CanonGeneratedModule,
        CanonModule
    );
    shared.ServiceRegistry.register(Canon);
    registerValidationChecks(Canon);
    if (!context.connection) {
        shared.workspace.ConfigurationProvider.initialized({});
    }
    return { shared, Canon };
}
