import { type Module, inject } from 'langium';
import {
    createDefaultModule,
    createDefaultSharedModule,
    type DefaultSharedModuleContext,
    type LangiumServices,
    type LangiumSharedServices,
    type PartialLangiumServices,
    type PartialLangiumSharedServices
} from 'langium/lsp';
import {
    MetacodeApiGeneratedModule,
    MetacodeGeneratedModule,
    MetacodeGeneratedSharedModule
} from './generated/module.js';
import { MetacodeExecuteCommandHandler } from './lsp/execute-command-handler.js';
import { MetacodeScopeComputation, MetacodeScopeProvider } from './metacode-scope.js';
import { MetacodeValidator, registerValidationChecks } from './metacode-validator.js';
import { ApiCompletionProvider } from './api-completion.js';
import { ApiDefinitionProvider } from './api-definition.js';
import { ApiScopeProvider } from './api-scope.js';
import { ApiValidator, registerApiValidationChecks } from './api-validator.js';

export type MetacodeAddedServices = {
    validation: {
        MetacodeValidator: MetacodeValidator;
    };
};

export type MetacodeApiAddedServices = {
    validation: {
        ApiValidator: ApiValidator;
    };
};

export type MetacodeServices = LangiumServices & MetacodeAddedServices;
export type MetacodeApiServices = LangiumServices & MetacodeApiAddedServices;

export const MetacodeSharedModule: Module<LangiumSharedServices, PartialLangiumSharedServices> = {
    lsp: {
        ExecuteCommandHandler: (services) => new MetacodeExecuteCommandHandler(services)
    }
};

export const MetacodeModule: Module<
    MetacodeServices,
    PartialLangiumServices & MetacodeAddedServices
> = {
    references: {
        ScopeComputation: (services) => new MetacodeScopeComputation(services),
        ScopeProvider: (services) => new MetacodeScopeProvider(services)
    },
    validation: {
        MetacodeValidator: () => new MetacodeValidator()
    }
};

export const MetacodeApiModule: Module<
    MetacodeApiServices,
    PartialLangiumServices & MetacodeApiAddedServices
> = {
    references: {
        ScopeProvider: (services) => new ApiScopeProvider(services)
    },
    lsp: {
        CompletionProvider: (services) => new ApiCompletionProvider(services),
        DefinitionProvider: (services) => new ApiDefinitionProvider(services)
    },
    validation: {
        ApiValidator: (services) => new ApiValidator(services)
    }
};

export function createMetacodeServices(context: DefaultSharedModuleContext): {
    shared: LangiumSharedServices;
    Metacode: MetacodeServices;
    MetacodeApi: MetacodeApiServices;
} {
    const shared = inject(
        createDefaultSharedModule(context),
        MetacodeGeneratedSharedModule,
        MetacodeSharedModule
    );
    const Metacode = inject(
        createDefaultModule({ shared }),
        MetacodeGeneratedModule,
        MetacodeModule
    );
    const MetacodeApi = inject(
        createDefaultModule({ shared }),
        MetacodeApiGeneratedModule,
        MetacodeApiModule
    );
    shared.ServiceRegistry.register(Metacode);
    shared.ServiceRegistry.register(MetacodeApi);
    registerValidationChecks(Metacode);
    registerApiValidationChecks(MetacodeApi);
    if (!context.connection) {
        shared.workspace.ConfigurationProvider.initialized({});
    }
    return { shared, Metacode, MetacodeApi };
}
