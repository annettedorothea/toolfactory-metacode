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
import { MetacodeGeneratedModule, MetacodeGeneratedSharedModule } from './generated/module.js';
import { MetacodeExecuteCommandHandler } from './lsp/execute-command-handler.js';
import { MetacodeScopeComputation, MetacodeScopeProvider } from './metacode-scope.js';
import { MetacodeValidator, registerValidationChecks } from './metacode-validator.js';

export type MetacodeAddedServices = {
    validation: {
        MetacodeValidator: MetacodeValidator;
    };
};

export type MetacodeServices = LangiumServices & MetacodeAddedServices;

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

export function createMetacodeServices(context: DefaultSharedModuleContext): {
    shared: LangiumSharedServices;
    Metacode: MetacodeServices;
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
    shared.ServiceRegistry.register(Metacode);
    registerValidationChecks(Metacode);
    if (!context.connection) {
        shared.workspace.ConfigurationProvider.initialized({});
    }
    return { shared, Metacode };
}
