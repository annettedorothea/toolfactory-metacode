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
    MetacodeGeneratedSharedModule,
    MetacodeUiGeneratedModule
} from './generated/module.js';
import { MetacodeExecuteCommandHandler } from './lsp/execute-command-handler.js';
import { MetacodeScopeComputation, MetacodeScopeProvider } from './metacode-scope.js';
import { MetacodeValidator, registerValidationChecks } from './metacode-validator.js';
import { ApiCompletionProvider } from './api-completion.js';
import { ApiDefinitionProvider } from './api-definition.js';
import { ApiScopeProvider } from './api-scope.js';
import { ApiValidator, registerApiValidationChecks } from './api-validator.js';
import { UiCompletionProvider } from './ui-completion.js';
import { UiDefinitionProvider } from './ui-definition.js';
import { UiScopeProvider } from './ui-scope.js';
import { UiValidator, registerUiValidationChecks } from './ui-validator.js';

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

export type MetacodeUiAddedServices = {
    validation: {
        UiValidator: UiValidator;
    };
};

export type MetacodeServices = LangiumServices & MetacodeAddedServices;
export type MetacodeApiServices = LangiumServices & MetacodeApiAddedServices;
export type MetacodeUiServices = LangiumServices & MetacodeUiAddedServices;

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

export const MetacodeUiModule: Module<
    MetacodeUiServices,
    PartialLangiumServices & MetacodeUiAddedServices
> = {
    references: {
        ScopeProvider: (services) => new UiScopeProvider(services)
    },
    lsp: {
        CompletionProvider: (services) => new UiCompletionProvider(services),
        DefinitionProvider: (services) => new UiDefinitionProvider(services)
    },
    validation: {
        UiValidator: (services) => new UiValidator(services)
    }
};

export function createMetacodeServices(context: DefaultSharedModuleContext): {
    shared: LangiumSharedServices;
    Metacode: MetacodeServices;
    MetacodeApi: MetacodeApiServices;
    MetacodeUi: MetacodeUiServices;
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
    const MetacodeUi = inject(
        createDefaultModule({ shared }),
        MetacodeUiGeneratedModule,
        MetacodeUiModule
    );
    shared.ServiceRegistry.register(Metacode);
    shared.ServiceRegistry.register(MetacodeApi);
    shared.ServiceRegistry.register(MetacodeUi);
    registerValidationChecks(Metacode);
    registerApiValidationChecks(MetacodeApi);
    registerUiValidationChecks(MetacodeUi);
    if (!context.connection) {
        shared.workspace.ConfigurationProvider.initialized({});
    }
    return { shared, Metacode, MetacodeApi, MetacodeUi };
}
